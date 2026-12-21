"use client";

import { useRouter } from "next/navigation";
import { useFeedback } from "@/components/feedback";
import { TxForm } from "@/components/TxForm";
import { TopBar } from "@/components/ui";

export default function AddPage() {
  const router = useRouter();
  const { toast } = useFeedback();

  return (
    <div className="pb-20 md:max-w-[560px] md:pb-0">
      <TopBar title="ເພີ່ມລາຍການ" backHref="/" />
      <h1 className="bg-panel mb-4 hidden text-2xl font-bold md:block">ເພີ່ມລາຍການ</h1>
      <div className="pt-2">
        <TxForm
          onSaved={() => {
            toast("ເພີ່ມລາຍການແລ້ວ");
            router.push("/list");
          }}
        />
      </div>
    </div>
  );
}
