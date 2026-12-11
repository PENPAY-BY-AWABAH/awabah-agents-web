"use client";

import { BackIcon } from "@/app/assets/back-icon";
import { HistorySection } from "../components/history";
import { useRouter } from "next/navigation";
import { Suspense } from "react";

export interface TransactionItem {
  title?: string;
}

const Page = () => {
  const router = useRouter();

  return (
    <Suspense fallback={<div />}>
      <div>
        <div className="mb-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 cursor-pointer"
          >
            <span className="hidden lg:block">
              <BackIcon />
            </span>
            <span className="lg:hidden">
              <BackIcon size={30} />
            </span>
            <span>Back</span>
          </button>
        </div>
        <HistorySection page={true} />
      </div>
    </Suspense>
  );
};

export default Page;