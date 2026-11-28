"use client";

import {XMarkIcon} from "@heroicons/react/24/outline";
import {KeyboardEvent, useState} from "react";

type Props = {
    value: string[];
    onChange: (value: string[]) => void;
    placeholder: string;
};

export function StackInput({value, onChange, placeholder}: Props) {
    const [draft, setDraft] = useState("");

    const addDraft = () => {
        const clean = draft.trim();
        if (!clean) return;
        if (!value.some((item) => item.toLowerCase() === clean.toLowerCase())) {
            onChange([...value, clean]);
        }
        setDraft("");
    };

    const remove = (item: string) => {
        onChange(value.filter((current) => current !== item));
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            addDraft();
        }
        if (event.key === "Backspace" && !draft && value.length > 0) {
            onChange(value.slice(0, -1));
        }
    };

    return (
        <div className="rounded-lg border border-base-content/20 bg-base-100 px-3 py-2 focus-within:outline focus-within:outline-2 focus-within:outline-primary">
            <div className="flex min-h-9 flex-wrap items-center gap-2">
                {value.map((item) => (
                    <span key={item} className="badge badge-primary badge-lg gap-1">
                        {item}
                        <button type="button" className="btn btn-ghost btn-xs h-4 min-h-4 px-0" onClick={() => remove(item)}>
                            <XMarkIcon className="h-3 w-3"/>
                        </button>
                    </span>
                ))}
                <input
                    className="min-w-40 flex-1 bg-transparent outline-none"
                    value={draft}
                    placeholder={value.length === 0 ? placeholder : ""}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={addDraft}
                />
            </div>
        </div>
    );
}
