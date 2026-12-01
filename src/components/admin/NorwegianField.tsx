import React, { useState } from "react";
import { studioInputFull } from "../../pages/admin/studioTheme";

// A date or time field in Norwegian format (dd.mm.åååå or tt:mm): shared by the semester plan and givertjeneste. The
// form keeps the stored value (an ISO day or "HH:MM"); see utils/norwegianDateInput.ts.

interface NorwegianFieldProps {
  id: string;
  /** The stored value: an ISO day or "HH:MM". */
  value: string;
  /** Shows the stored value as Norwegian text. */
  toText: (value: string) => string;
  /** Reads the typed text back to the stored value, or "" while it is incomplete or invalid. */
  fromText: (text: string) => string;
  placeholder: string;
  onChange: (value: string) => void;
}

/** A plain text field in Norwegian format. It keeps what is typed, and tidies it when the field is left. */
export const NorwegianField: React.FC<NorwegianFieldProps> = ({ id, value, toText, fromText, placeholder, onChange }) => {
  const [text, setText] = useState(() => toText(value));
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      placeholder={placeholder}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(fromText(event.target.value));
      }}
      onBlur={() => {
        const parsed = fromText(text);
        if (parsed) setText(toText(parsed));
      }}
      className={studioInputFull}
    />
  );
};
