// RF-CF-04: changing the shop's hours day by day; like the parameters, they wait for «Guardar cambios».
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { initialShopHours, type ShopDay } from "@shared/shopHours/shopHours";
import { shopHoursLimits } from "@shared/shopHours/shopHoursLimits";
import type { Admin } from "./createAdmin";

export interface ShopHoursActions {
  // A day opens again with the hours it had, or those of the initial weekdays.
  setDayOpen: (day: number, isOpen: boolean) => void;
  // «−» and «+»: half an hour earlier or later, within the day.
  stepDayTime: (day: number, moment: keyof ShopDay, direction: 1 | -1) => void;
  // «Volver al horario inicial».
  hoursToInitial: () => void;
}

const usual: ShopDay = { opens: 9 * 60, closes: 17 * 60 };

const withDay = (store: Admin, day: number, opening: ShopDay | null): void => {
  store.typedHours.value = store.typedHours.value.map((other, index) => (index === day ? opening : other));
};

export const shopHoursActions = (store: Admin): ShopHoursActions => ({
  setDayOpen: (day, isOpen) =>
    withDay(store, day, isOpen ? (store.savedHours.value[day] ?? initialShopHours[day] ?? usual) : null),
  stepDayTime: (day, moment, direction) => {
    const opening = store.typedHours.value[day] ?? usual;
    const { stepMinutes, lastMinute } = shopHoursLimits;
    const minute = Math.min(lastMinute, Math.max(0, opening[moment] + direction * stepMinutes));
    withDay(store, day, { ...opening, [moment]: minute });
  },
  hoursToInitial: () => {
    store.typedHours.value = initialShopHours;
    showToast({ text: "Volvió al horario inicial", isOk: true });
  },
});
