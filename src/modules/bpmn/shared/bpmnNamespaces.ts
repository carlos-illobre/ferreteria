// The only namespaces of a BPMN 2.0 file the module reads and writes (ADR-0051 §2), with the prefix each one gets
// once read, whatever the file called it. xsi is known only so its attributes are dropped quietly.
export const bpmnNamespaces = {
  bpmn: "http://www.omg.org/spec/BPMN/20100524/MODEL",
  bpmndi: "http://www.omg.org/spec/BPMN/20100524/DI",
  dc: "http://www.omg.org/spec/DD/20100524/DC",
  di: "http://www.omg.org/spec/DD/20100524/DI",
  xsi: "http://www.w3.org/2001/XMLSchema-instance",
} as const;
