// CU-17 RF-EM-03
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Card, CardBody, Empty, Facts, LinkButton } from "@lib/ui/index";
import type { Report } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";
import { ReportHead } from "./ReportHead";
import { StateButtons } from "./StateButtons";
import text from "@lib/theme/text.module.css";
import styles from "./FeedbackSide.module.css";

// Who, when and the screen it was sent from, which opens it.
const ReportFacts = ({ report }: { report: Report }): JSX.Element => {
  const navigate = useNavigate();
  const path = report.fromPath;
  const from = path ? <LinkButton onClick={() => navigate(path)}>{report.from}</LinkButton> : report.from;
  return (
    <Facts
      rows={[
        ["Quién", report.who],
        ["Cuándo", report.when],
        ["Desde", from],
      ]}
    />
  );
};

// The open report; a new one pops in (feedback.html renderSide, .fb-pop).
const SideCard = ({ report }: { report: Report }): JSX.Element => (
  <Card tag="aside" isScroll isPop isFootStacked isFootLoose foot={<StateButtons report={report} />}>
    <CardBody gap="s4">
      <ReportHead report={report} />
      <ReportFacts report={report} />
    </CardBody>
  </Card>
);

export const FeedbackSide = (): JSX.Element => {
  const report = useFeedback().opened.value;
  if (!report)
    return (
      <Card tag="aside" isScroll isPop>
        <Empty icon="message-square-text" class={styles.empty}>
          <div class={text.quiet}>
            Se reporta desde cualquier pantalla, con el botón de mensaje de arriba a la derecha.
          </div>
        </Empty>
      </Card>
    );
  return <SideCard key={report.id} report={report} />;
};
