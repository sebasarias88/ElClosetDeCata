import { Suspense } from "react";
import { OrderConfirmView } from "@/components/store/CheckoutView";

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-16"><div className="sk mx-auto h-[520px] max-w-2xl rounded-2xl" /></div>}>
      <OrderConfirmView />
    </Suspense>
  );
}
