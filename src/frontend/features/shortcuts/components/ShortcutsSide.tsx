// CU-24 (P-25): the search and the screens, the whole app's first, with how many keys the person changed in each.
import type { JSX } from "preact";
import { Help, List, ListItem, SearchField } from "@modules/ui-kit/client/ui/index";
import type { ShownPlace } from "../createShortcuts";
import { useShortcuts } from "../useShortcuts";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ShortcutsLayout.module.css";

const ShortcutsHelp = (): JSX.Element => (
  <Help title="Los atajos de teclado" width={340}>
    <p>
      Mantené apretada la tecla <b>Alt</b>: cada botón muestra su letra. Con <b>Alt y esa letra</b> pasa lo
      mismo que con un clic.
    </p>
    <p>
      Las <b>flechas</b> recorren todo, también las cajas de texto. Para escribir en una, apretá <b>Enter</b>{" "}
      o <b>Tab</b>; adentro, las flechas recorren el texto. <b>Tab</b> pasa a la caja siguiente y <b>Esc</b>{" "}
      sale.
    </p>
    <p>
      Podés cambiar cualquier atajo. Son tuyos: los encontrás en cualquier computadora donde entres, y no
      cambian los de los demás.
    </p>
  </Help>
);

const PlaceItem = ({ place }: { place: ShownPlace }): JSX.Element => {
  const store = useShortcuts();
  const { ownCount } = place;
  return (
    <ListItem
      class={styles.place}
      isOpen={place.id === store.opened.value?.id}
      end={
        ownCount > 0 && <span class={styles.own}>{`${ownCount} ${ownCount === 1 ? "tuya" : "tuyas"}`}</span>
      }
      onClick={() => store.open(place.id)}
    >
      <span class={text.row}>{place.name}</span>
    </ListItem>
  );
};

export const ShortcutsSide = (): JSX.Element => {
  const store = useShortcuts();
  return (
    <div class={styles.side}>
      <div class={styles.search}>
        <SearchField
          class={styles.field}
          value={store.query.value}
          placeholder="Buscá una acción o una tecla"
          data-main-box
          onInput={store.search}
        />
        <ShortcutsHelp />
      </div>
      {store.listed.value.length > 0 && (
        <List class={styles.places}>
          {store.listed.value.map((place) => (
            <PlaceItem key={place.id} place={place} />
          ))}
        </List>
      )}
    </div>
  );
};
