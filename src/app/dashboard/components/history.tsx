"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import moment from "moment";
import { DatabaseIcon } from "lucide-react";
import { OutflowIcon } from "@/app/assets/outflow-icon";
import BaseInputSearch from "@/app/components/baseInputSearch";
import { BaseLoader } from "@/app/components/baseLoader";
import { COLOURS, CONSTANT, NairaSymbol, ROUTES } from "@/app/includes/constants";
import useHttpHook from "@/app/includes/useHttpHook";

export interface HistoryItemProp {
  amount?: string | number;
  id?: string;
  email?: string;
  ref?: string;
  status?: string;
  memo?: string;
  accountNumber?: string;
  bankName?: string;
  createdAt?: string;
  type?: string;
  currency?: string;
  fullName?: string;
}

type BtnType = "withdrawal" | "remittance";

const VALID_SECTIONS: BtnType[] = ["withdrawal", "remittance"];

function getSavedSection(): BtnType {
  if (typeof window === "undefined") return "withdrawal";
  const saved = localStorage.getItem(CONSTANT.LocalStore.historySection) as BtnType | null;
  return saved && VALID_SECTIONS.includes(saved) ? saved : "withdrawal";
}

export const HistorySection = ({ page }: { page?: boolean }) => {
  const [selectedItem, setSelectedItem] = useState<BtnType>(getSavedSection);
  const [list, setList] = useState<HistoryItemProp[]>([]);
  const [searchResults, setSearchResults] = useState<HistoryItemProp[] | null>(null);
  const [searchText, setSearchText] = useState("");

  const { getAllWithdrawals, handleSearchTransactions, getAllTransactions, loading } =
    useHttpHook();

  const fetchWithdrawals = useCallback(
    async (pageNum: number) => {
      try {
        const res = await getAllWithdrawals(pageNum);
        const items: HistoryItemProp[] =
          res?.status && Array.isArray(res.data?.list) ? res.data.list : [];
        setList(items);
      } catch {
        setList([]);
      }
    },
    [getAllWithdrawals]
  );

  const fetchRemittance = useCallback(
    async (pageNum: number) => {
      try {
        const res = await getAllTransactions(pageNum);
        const rawItems: HistoryItemProp[] =
          res?.status && Array.isArray(res.data?.list) ? res.data.list : [];
        setList(rawItems);
      } catch {
        setList([]);
      }
    },
    [getAllTransactions]
  );

  // Fetch data whenever the active tab changes; setState only runs asynchronously after await
  useEffect(() => {
    let active = true;

    const load = async () => {
      if (selectedItem === "withdrawal") {
        await fetchWithdrawals(1);
      } else {
        await fetchRemittance(1);
      }
      if (active) {
        setSearchResults(null);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [selectedItem, fetchWithdrawals, fetchRemittance]);

  const handleSelectTab = (tab: BtnType) => {
    setSelectedItem(tab);
    setSearchText("");
    setSearchResults(null);
    if (typeof window !== "undefined") {
      localStorage.setItem(CONSTANT.LocalStore.historySection, tab);
    }
  };

  const handleSearch = async (search: string) => {
    setSearchText(search);
    const trimmed = search.trim();

    if (!trimmed) {
      setSearchResults(null);
      return;
    }

    try {
      const res = await handleSearchTransactions(1, trimmed);
      setSearchResults(res?.status && Array.isArray(res.data?.list) ? res.data.list : []);
    } catch {
      setSearchResults([]);
    }
  };

  const filteredList = useMemo(() => {
    if (searchResults !== null) {
      return searchResults;
    }
    if (selectedItem === "remittance") {
      return list.filter((item) => item.status === "success");
    }
    return list;
  }, [list, searchResults, selectedItem]);

  const formatMemo = (memo?: string) => {
    if (!memo) return "";
    return memo.replace("initialized .", ".").replace("Naira ", "");
  };

  return (
    <div>
      {page && (
        <div className="relative">
          <BaseInputSearch
            name="search"
            onValueChange={({ target }) => handleSearch(target.value)}
            value={searchText}
            placeholder="Search..."
            className="bg-[#C4C4C426] h-[100px]"
          />
        </div>
      )}

      <div className="flex lg:grid lg:grid-cols-5 font-medium items-center mt-4 text-[14px] lg:text-[24px] gap-5">
        <div className="flex-grow lg:col-span-1">
          <button
            type="button"
            onClick={() => handleSelectTab("withdrawal")}
            className={`cursor-pointer ${
              selectedItem === "withdrawal" ? "text-black" : "text-gray-400"
            }`}
          >
            Withdrawal History
          </button>
        </div>

        <div className="flex-grow lg:col-span-3">
          <button
            type="button"
            onClick={() => handleSelectTab("remittance")}
            className={`cursor-pointer ${
              selectedItem === "remittance" ? "text-black" : "text-gray-400"
            }`}
          >
            Remittance History
          </button>
        </div>

        <div className="justify-end items-end text-right">
          {!page && (
            <Link href={ROUTES.history} className={`text-${COLOURS.green} text-right`}>
              View All
            </Link>
          )}
        </div>
      </div>

      {loading && (
        <div className="m-auto mt-5 text-center">
          <div className="m-auto flex justify-center items-center text-center">
            <BaseLoader color="green" size="lg" />
          </div>
          <div className="m-auto text-center">
            {selectedItem === "withdrawal" ? "Fetching Withdrawals..." : "Fetching Remittances..."}
          </div>
        </div>
      )}

      <div className="mb-[120px]">
        {!loading && filteredList.length === 0 && (
          <div className="m-auto my-5 mt-[50px] mb-[150px] text-center">
            <div className="m-auto flex justify-center items-center text-center">
              <DatabaseIcon className="text-[#999]" size={50} />
            </div>
            <div className="m-auto text-center text-[#444444]">No record found!</div>
          </div>
        )}

        <div className="my-8 mt-6 grid gap-3">
          {filteredList.map((item, i) => {
            const isPending = item.status === "pending";
            const statusClasses = isPending
              ? "text-red-700 border-red-700"
              : "text-green-700 border-green-700";

            return (
              <div
                key={item.id ?? item.ref ?? i}
                className="lg:h-[80px] pb-2 flex gap-3 items-center border-b-[0.5px] border-b-gray-200"
              >
                <span className={`${statusClasses} ${item.memo?.includes("Payment") ? "flip-vertical" : ""}`}>
                  <OutflowIcon />
                </span>

                <div className="flex-1">
                  <div className="text-[#000000] text-[18px]">
                    {formatMemo(item.memo)}
                    {selectedItem === "remittance" && item.fullName && (
                      <span className="text-gray-400"> ~ {item.fullName}</span>
                    )}
                  </div>

                  {item.ref && item.ref.includes("AWA-C") && (
                    <div className="text-[#000000] text-[14px]">{item.ref}</div>
                  )}

                  <div className="text-[#000000] text-[14px]">
                    {NairaSymbol}
                    {item.amount}
                  </div>

                  {item.createdAt && (
                    <div className="text-[#000000A6] text-[12px]">
                      {moment(item.createdAt).format("Do MMM YYYY, hh:mm A")}
                    </div>
                  )}
                </div>

                <div>
                  <span className={`${statusClasses} rounded-md border-[1px] px-3 py-1 text-[14px]`}>
                    {item.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};