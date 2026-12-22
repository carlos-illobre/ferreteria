// The single point every write goes through (ADR-0050 §3, RF-AU-20): auditedDialect(dialect) is the host's
// dialect whose driver, inside an open action, notes the writes of its edited tables (noteWrite.ts). Transactions
// keep their notes until they commit; outside an action the driver only passes through (RF-AU-02).
import type { DatabaseConnection, Dialect, Driver, QueryCompiler } from "kysely";
import { settleTransaction, type ActionStorage } from "./actionContext";
import type { TableDeclaration } from "./auditSetup";
import { noteWrite, unreadable } from "./noteWrite";

export interface WriteWatch {
  storage: ActionStorage;
  tables: Readonly<Record<string, TableDeclaration>>;
  strict: boolean;
}

type Savepoint = NonNullable<Driver["savepoint"]>;

const watchedConnection = (connection: DatabaseConnection, watch: Watch): DatabaseConnection => ({
  executeQuery: (query, options) =>
    noteWrite({ connection, query, watch }, () => connection.executeQuery(query, options)),
  streamQuery: (query, chunkSize, options) => connection.streamQuery(query, chunkSize, options),
});

type Watch = WriteWatch & { compiler: QueryCompiler };
type InnerOf = (connection: DatabaseConnection) => DatabaseConnection;

const savepoints = (inner: Driver, watch: Watch, innerOf: InnerOf): Partial<Driver> => {
  const through =
    (method: Savepoint): Savepoint =>
    (connection, name, compile) =>
      method.call(inner, innerOf(connection), name, compile);
  // Which rows a savepoint rollback takes back is not tracked: inside an action, every edited table loses detail.
  const opened =
    (method: Savepoint): Savepoint =>
    async (connection, name, compile) => {
      const action = watch.storage.getStore();
      const site = { action, watch, connection: innerOf(connection), why: "a savepoint" };
      if (action) for (const table of action.edits) unreadable({ ...site, action, table });
      await through(method)(connection, name, compile);
    };
  return {
    ...(inner.savepoint && { savepoint: opened(inner.savepoint) }),
    ...(inner.rollbackToSavepoint && { rollbackToSavepoint: through(inner.rollbackToSavepoint) }),
    ...(inner.releaseSavepoint && { releaseSavepoint: through(inner.releaseSavepoint) }),
  };
};

const auditedDriver = (inner: Driver, watch: Watch): Driver => {
  const inners = new WeakMap<DatabaseConnection, DatabaseConnection>();
  // Kysely hands back only connections this driver acquired.
  const innerOf: InnerOf = (connection) => inners.get(connection) as DatabaseConnection;
  return {
    init: (options) => inner.init(options),
    acquireConnection: async (options) => {
      const connection = await inner.acquireConnection(options);
      const wrapped = watchedConnection(connection, watch);
      inners.set(wrapped, connection);
      return wrapped;
    },
    beginTransaction: async (connection, settings) => {
      await inner.beginTransaction(innerOf(connection), settings);
      watch.storage.getStore()?.open.set(innerOf(connection), []);
    },
    commitTransaction: async (connection) => {
      await inner.commitTransaction(innerOf(connection));
      settleTransaction(watch.storage.getStore(), innerOf(connection), true);
    },
    rollbackTransaction: async (connection) => {
      settleTransaction(watch.storage.getStore(), innerOf(connection), false);
      await inner.rollbackTransaction(innerOf(connection));
    },
    ...savepoints(inner, watch, innerOf),
    releaseConnection: (connection, options) => inner.releaseConnection(innerOf(connection), options),
    destroy: (options) => inner.destroy(options),
  };
};

export const auditedDialect = (dialect: Dialect, watch: WriteWatch): Dialect => ({
  createAdapter: () => dialect.createAdapter(),
  createIntrospector: (db) => dialect.createIntrospector(db),
  createQueryCompiler: () => dialect.createQueryCompiler(),
  createDriver: () =>
    auditedDriver(dialect.createDriver(), { ...watch, compiler: dialect.createQueryCompiler() }),
});
