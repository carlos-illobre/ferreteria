// CU-06 CU-07 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";

export interface AddToSaleButtonProps {
  productId: string;
  // A product not for sale (symbolic price, RF-LP-14) cannot be added.
  isDisabled?: boolean;
  // The phone's bar says only the words.
  hasIcon?: boolean;
}

// RF-US-07: the product goes to the sale in progress, and Vender opens with it.
export const AddToSaleButton = ({
  productId,
  isDisabled,
  hasIcon = true,
}: AddToSaleButtonProps): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock
      isDisabled={isDisabled ?? false}
      onClick={() => navigate(`/sell?add=${productId}`)}
    >
      {hasIcon && <Icon name="shopping-cart" />}
      <span>Agregar a la venta</span>
    </Button>
  );
};
