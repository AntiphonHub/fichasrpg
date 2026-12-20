import {
	type ClipboardEvent,
	type KeyboardEvent,
	type RefCallback,
	useRef,
} from "react";
import { Input } from "./input";

const OTP_SLOTS = [1, 2, 3, 4, 5, 6] as const;
const OTP_LENGTH = OTP_SLOTS.length;

export function InputOTP({
	id,
	value,
	onChange,
	onBlur,
	inputRef,
	disabled,
	invalid,
	describedBy,
}: {
	id: string;
	value: string;
	onChange: (value: string) => void;
	onBlur: () => void;
	inputRef?: RefCallback<HTMLInputElement>;
	disabled?: boolean;
	invalid?: boolean;
	describedBy?: string;
}) {
	const refs = useRef<(HTMLInputElement | null)[]>([]);
	const digits = Array.from({ length: OTP_LENGTH }, (_, index) =>
		/^\d$/.test(value[index] ?? "") ? value[index] : "",
	);

	function focusDigit(index: number) {
		const input = refs.current[Math.max(0, Math.min(index, OTP_LENGTH - 1))];
		input?.focus();
		input?.select();
	}

	function updateDigits(next: string[]) {
		// Preserve a posição de campos vazios até que todos os dígitos sejam preenchidos.
		onChange(
			next
				.map((digit) => digit || " ")
				.join("")
				.trimEnd(),
		);
	}

	function insertDigits(index: number, input: string) {
		const numbers = input.replace(/\D/g, "").slice(0, OTP_LENGTH);
		if (!numbers) return;
		const start = numbers.length === OTP_LENGTH ? 0 : index;
		const next = [...digits];
		const inserted = numbers.slice(0, OTP_LENGTH - start);
		for (const [offset, digit] of [...inserted].entries()) {
			next[start + offset] = digit;
		}
		updateDigits(next);
		focusDigit(start + inserted.length);
	}

	function eraseDigit(index: number) {
		const next = [...digits];
		const target = digits[index] || index === 0 ? index : index - 1;
		next[target] = "";
		updateDigits(next);
		focusDigit(index - 1);
	}

	function handleKeyDown(
		event: KeyboardEvent<HTMLInputElement>,
		index: number,
	) {
		if (event.key === "Backspace") {
			event.preventDefault();
			eraseDigit(index);
		} else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
			event.preventDefault();
			focusDigit(index + (event.key === "ArrowLeft" ? -1 : 1));
		}
	}

	function handlePaste(event: ClipboardEvent<HTMLInputElement>, index: number) {
		event.preventDefault();
		insertDigits(index, event.clipboardData.getData("text"));
	}

	return (
		<fieldset
			className="grid min-w-0 grid-cols-6 gap-2 sm:gap-3"
			disabled={disabled}
		>
			<legend className="sr-only">Código de recuperação de 6 dígitos</legend>
			{OTP_SLOTS.map((slot) => {
				const index = slot - 1;
				return (
					<Input
						key={slot}
						id={slot === 1 ? id : `${id}-${slot}`}
						ref={(input) => {
							refs.current[index] = input;
							if (index === 0) inputRef?.(input);
						}}
						type="text"
						inputMode="numeric"
						autoComplete={index === 0 ? "one-time-code" : "off"}
						maxLength={OTP_LENGTH}
						pattern="[0-9]*"
						spellCheck={false}
						aria-label={`Dígito ${slot} de ${OTP_LENGTH}`}
						aria-invalid={invalid}
						aria-describedby={describedBy}
						className="h-13 rounded-xl px-0 text-center text-xl font-medium tabular-nums md:text-xl"
						value={digits[index]}
						onFocus={(event) => event.currentTarget.select()}
						onClick={(event) => event.currentTarget.select()}
						onBlur={onBlur}
						onChange={(event) => {
							const input = event.currentTarget.value;
							if (input === "") eraseDigit(index);
							else insertDigits(index, input);
						}}
						onKeyDown={(event) => handleKeyDown(event, index)}
						onPaste={(event) => handlePaste(event, index)}
					/>
				);
			})}
		</fieldset>
	);
}
