// CU-10 RF-VE-13
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Empty, Icon } from "@lib/ui/index";
import { useSales } from "../useSales";
import text from "./salesText.module.css";

// No sales yet: the cash register is still closed, or nothing was charged today (sales.html emptyHtml).
export const SalesEmpty = ({ class: className = "" }: { class?: string | undefined }): JSX.Element => {
  const navigate = useNavigate();
  if (!useSales().day.value.opening)
    return (
      <div class={className}>
        <Empty icon="lock-open" title="La caja todavía no se abrió">
          <div class={text.quiet}>Al abrirla se anota la hora y el cambio del cajón.</div>
        </Empty>
      </div>
    );
  return (
    <div class={className}>
      <Empty icon="receipt-text" title="Todavía no hay ventas hoy">
        <div class={text.quiet}>Las ventas aparecen acá apenas se cobran.</div>
        <Button variant="soft" size="sm" onClick={() => navigate("/sell")}>
          <Icon name="shopping-cart" size="s" />
          Ir a vender
        </Button>
      </Empty>
    </div>
  );
};
