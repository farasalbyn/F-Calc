import { useState, useEffect, useCallback } from "react";
import { Delete, RotateCcw } from "lucide-react";

type Operator = "+" | "−" | "×" | "÷";

const MAX_INPUT_LENGTH = 12;

function formatNumber(value: string): string {
  if (value === "Error") return value;
  const num = Number(value);
  if (!Number.isFinite(num)) return "Error";
  if (value.includes(".") && !value.endsWith(".")) {
    const [intPart, decPart] = value.split(".");
    const formattedInt = Number(intPart).toLocaleString("en-US", { maximumFractionDigits: 0 });
    return `${intPart === "" ? "0" : formattedInt}.${decPart}`;
  }
  return num.toLocaleString("en-US", { maximumFractionDigits: MAX_INPUT_LENGTH - 1 });
}

function compute(a: number, b: number, op: Operator): number {
  switch (op) {
    case "+": return a + b;
    case "−": return a - b;
    case "×": return a * b;
    case "÷": return b === 0 ? NaN : a / b;
  }
}

export default function App() {
  const [display, setDisplay] = useState("0");
  const [previous, setPrevious] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [expression, setExpression] = useState("");
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const inputDigit = useCallback((digit: string) => {
    setPressedKey(digit);
    if (justEvaluated) {
      setDisplay(digit);
      setExpression("");
      setJustEvaluated(false);
      return;
    }
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      if (display.replace(/[-.]/g, "").length >= MAX_INPUT_LENGTH) return;
      setDisplay(display === "0" ? digit : display + digit);
    }
  }, [display, waitingForOperand, justEvaluated]);

  const inputDot = useCallback(() => {
    setPressedKey(".");
    if (justEvaluated) {
      setDisplay("0.");
      setExpression("");
      setJustEvaluated(false);
      return;
    }
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(".")) setDisplay(display + ".");
  }, [display, waitingForOperand, justEvaluated]);

  const clearAll = useCallback(() => {
    setPressedKey("AC");
    setDisplay("0");
    setPrevious(null);
    setOperator(null);
    setWaitingForOperand(false);
    setExpression("");
    setJustEvaluated(false);
  }, []);

  const toggleSign = useCallback(() => {
    setPressedKey("+/-");
    if (display === "0" || display === "Error") return;
    setDisplay(display.startsWith("-") ? display.slice(1) : `-${display}`);
  }, [display]);

  const percent = useCallback(() => {
    setPressedKey("%");
    if (display === "Error") return;
    const value = Number(display);
    if (previous !== null && operator) {
      const result = previous * (value / 100);
      setDisplay(String(result));
    } else {
      setDisplay(String(value / 100));
    }
  }, [display, previous, operator]);

  const performOperator = useCallback((nextOp: Operator) => {
    setPressedKey(nextOp);
    if (display === "Error") return;

    const inputValue = Number(display);

    if (previous === null) {
      setPrevious(inputValue);
      setExpression(`${formatNumber(display)} ${nextOp}`);
    } else if (operator && !waitingForOperand) {
      const result = compute(previous, inputValue, operator);
      if (!Number.isFinite(result)) {
        setDisplay("Error");
        setPrevious(null);
        setOperator(null);
        setExpression("");
        return;
      }
      const rounded = String(Number(result.toPrecision(12)));
      setPrevious(Number(rounded));
      setDisplay(rounded);
      setExpression(`${formatNumber(rounded)} ${nextOp}`);
    } else {
      setExpression(`${formatNumber(String(previous))} ${nextOp}`);
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
    setJustEvaluated(false);
  }, [display, previous, operator, waitingForOperand]);

  const equals = useCallback(() => {
    setPressedKey("=");
    if (display === "Error" || operator === null || previous === null) return;

    const inputValue = Number(display);
    const result = compute(previous, inputValue, operator);

    if (!Number.isFinite(result)) {
      setDisplay("Error");
      setPrevious(null);
      setOperator(null);
      setExpression("");
      setJustEvaluated(false);
      return;
    }

    const rounded = String(Number(result.toPrecision(12)));
    setExpression(`${formatNumber(String(previous))} ${operator} ${formatNumber(display)} =`);
    setDisplay(rounded);
    setPrevious(null);
    setOperator(null);
    setWaitingForOperand(false);
    setJustEvaluated(true);
  }, [display, operator, previous]);

  const backspace = useCallback(() => {
    setPressedKey("backspace");
    if (justEvaluated || display === "Error") {
      clearAll();
      return;
    }
    if (waitingForOperand) return;
    if (display.length <= 1 || (display.length === 2 && display.startsWith("-"))) {
      setDisplay("0");
    } else {
      setDisplay(display.slice(0, -1));
    }
  }, [display, waitingForOperand, justEvaluated, clearAll]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (k >= "0" && k <= "9") inputDigit(k);
      else if (k === ".") inputDot();
      else if (k === "+") performOperator("+");
      else if (k === "-") performOperator("−");
      else if (k === "*") performOperator("×");
      else if (k === "/") { e.preventDefault(); performOperator("÷"); }
      else if (k === "Enter" || k === "=") { e.preventDefault(); equals(); }
      else if (k === "Backspace") backspace();
      else if (k === "Escape") clearAll();
      else if (k === "%") percent();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [inputDigit, inputDot, performOperator, equals, backspace, clearAll, percent]);

  useEffect(() => {
    if (pressedKey) {
      const t = setTimeout(() => setPressedKey(null), 150);
      return () => clearTimeout(t);
    }
  }, [pressedKey]);

  const isPressed = (key: string) => pressedKey === key;

  const baseBtn =
    "relative h-16 rounded-2xl flex items-center justify-center select-none " +
    "transition-all duration-150 ease-out active:scale-95 font-medium text-xl " +
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300/60";

  // Numbers — soft white-to-blue gradient
  const numBtn =
    "bg-gradient-to-b from-white to-blue-50 text-black shadow-md shadow-black/10 " +
    "hover:from-blue-50 hover:to-blue-100 border border-blue-100/60";

  // Functions — dark black-to-blue gradient
  const fnBtn =
    "bg-gradient-to-b from-black to-blue-950 text-white shadow-md shadow-black/30 " +
    "hover:from-blue-950 hover:to-black border border-white/10";

  // Operators — blue gradient
  const opBtn =
    "bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-md shadow-blue-700/30 " +
    "hover:from-blue-400 hover:to-blue-600 border border-blue-400/30";

  const opActiveBtn =
    "bg-gradient-to-b from-blue-400 to-blue-500 text-white ring-2 ring-blue-300 " +
    "shadow-lg shadow-blue-500/40";

  // Equals — brighter blue gradient
  const eqBtn =
    "bg-gradient-to-b from-blue-400 to-blue-600 text-white shadow-lg shadow-blue-500/30 " +
    "hover:from-blue-300 hover:to-blue-500 border border-blue-300/40";

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-black via-blue-950 to-black flex items-center justify-center p-4 font-sans antialiased">
      <div className="w-full max-w-sm">
        <div className="relative rounded-[28px] bg-gradient-to-b from-slate-900 to-black border border-blue-200/10 shadow-2xl shadow-black/50 overflow-hidden">
          {/* Display */}
          <div className="bg-gradient-to-b from-black to-blue-950/80 px-6 pt-7 pb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-400 shadow shadow-blue-400/50" />
                <span className="text-[11px] uppercase tracking-[0.2em] text-blue-200/50 font-medium">F-Calc</span>
              </div>
              <button
                onClick={clearAll}
                className="text-blue-200/40 hover:text-blue-300 transition-colors"
                title="Clear all"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Expression line */}
            <div className="h-6 text-right text-blue-200/40 text-sm font-medium truncate px-1">
              {expression || "\u00A0"}
            </div>

            {/* Main display */}
            <div
              className="text-right text-white font-semibold tracking-tight tabular-nums leading-none transition-all duration-200"
              style={{
                fontSize: display.length > 9 ? "2.25rem" : display.length > 6 ? "2.75rem" : "3.25rem",
              }}
            >
              {display === "Error" ? "Error" : formatNumber(display)}
            </div>
          </div>

          {/* Keypad */}
          <div className="bg-gradient-to-b from-slate-900 to-black p-4 space-y-3">
            {/* Row 1 */}
            <div className="grid grid-cols-4 gap-2.5">
              <button onClick={clearAll} className={`${baseBtn} ${fnBtn} ${isPressed("AC") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-base">AC</span>
              </button>
              <button onClick={toggleSign} className={`${baseBtn} ${fnBtn} ${isPressed("+/-") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-base">+/−</span>
              </button>
              <button onClick={percent} className={`${baseBtn} ${fnBtn} ${isPressed("%") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-lg">%</span>
              </button>
              <button onClick={() => performOperator("÷")} className={`${baseBtn} ${operator === "÷" && waitingForOperand ? opActiveBtn : opBtn} ${isPressed("÷") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-2xl leading-none">÷</span>
              </button>
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-4 gap-2.5">
              <button onClick={() => inputDigit("7")} className={`${baseBtn} ${numBtn} ${isPressed("7") ? "scale-95 brightness-105" : ""}`}>7</button>
              <button onClick={() => inputDigit("8")} className={`${baseBtn} ${numBtn} ${isPressed("8") ? "scale-95 brightness-105" : ""}`}>8</button>
              <button onClick={() => inputDigit("9")} className={`${baseBtn} ${numBtn} ${isPressed("9") ? "scale-95 brightness-105" : ""}`}>9</button>
              <button onClick={() => performOperator("×")} className={`${baseBtn} ${operator === "×" && waitingForOperand ? opActiveBtn : opBtn} ${isPressed("×") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-2xl leading-none">×</span>
              </button>
            </div>

            {/* Row 3 */}
            <div className="grid grid-cols-4 gap-2.5">
              <button onClick={() => inputDigit("4")} className={`${baseBtn} ${numBtn} ${isPressed("4") ? "scale-95 brightness-105" : ""}`}>4</button>
              <button onClick={() => inputDigit("5")} className={`${baseBtn} ${numBtn} ${isPressed("5") ? "scale-95 brightness-105" : ""}`}>5</button>
              <button onClick={() => inputDigit("6")} className={`${baseBtn} ${numBtn} ${isPressed("6") ? "scale-95 brightness-105" : ""}`}>6</button>
              <button onClick={() => performOperator("−")} className={`${baseBtn} ${operator === "−" && waitingForOperand ? opActiveBtn : opBtn} ${isPressed("−") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-2xl leading-none">−</span>
              </button>
            </div>

            {/* Row 4 */}
            <div className="grid grid-cols-4 gap-2.5">
              <button onClick={() => inputDigit("1")} className={`${baseBtn} ${numBtn} ${isPressed("1") ? "scale-95 brightness-105" : ""}`}>1</button>
              <button onClick={() => inputDigit("2")} className={`${baseBtn} ${numBtn} ${isPressed("2") ? "scale-95 brightness-105" : ""}`}>2</button>
              <button onClick={() => inputDigit("3")} className={`${baseBtn} ${numBtn} ${isPressed("3") ? "scale-95 brightness-105" : ""}`}>3</button>
              <button onClick={() => performOperator("+")} className={`${baseBtn} ${operator === "+" && waitingForOperand ? opActiveBtn : opBtn} ${isPressed("+") ? "scale-95 brightness-125" : ""}`}>
                <span className="text-2xl leading-none">+</span>
              </button>
            </div>

            {/* Row 5 */}
            <div className="grid grid-cols-4 gap-2.5">
              <button onClick={() => inputDigit("0")} className={`${baseBtn} ${numBtn} col-span-2 ${isPressed("0") ? "scale-95 brightness-105" : ""}`}>
                <span className="pr-8">0</span>
              </button>
              <button onClick={inputDot} className={`${baseBtn} ${numBtn} ${isPressed(".") ? "scale-95 brightness-105" : ""}`}>
                <span className="text-2xl leading-none">.</span>
              </button>
              <button onClick={backspace} className={`${baseBtn} ${fnBtn} ${isPressed("backspace") ? "scale-95 brightness-125" : ""}`} title="Backspace">
                <Delete className="h-5 w-5" strokeWidth={2.5} />
              </button>
            </div>

            {/* Equals */}
            <button onClick={equals} className={`${baseBtn} h-16 ${eqBtn} w-full ${isPressed("=") ? "scale-95 brightness-125" : ""}`}>
              <span className="text-2xl leading-none">=</span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-blue-200/40 mt-4">
          Tip: gunakan keyboard — angka, + − × ÷, Enter, Backspace, Esc
        </p>
      </div>
    </div>
  );
}
