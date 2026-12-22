import { useId } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { FormField } from "@/features/auth/components/form-field";
import type {
	SheetField,
	SheetSection,
	SheetValues,
} from "../schemas/mesa-sheet.schema";

export const sheetTextarea =
	"min-h-20 w-full resize-y rounded-xl border border-input bg-field px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MesaSheetFields({
	section,
	values,
	globalValues,
	change,
}: {
	section: SheetSection;
	values: SheetValues;
	globalValues?: SheetValues;
	change: (values: SheetValues) => void;
}) {
	const groups = section.rows ?? [];
	const grouped = new Set(groups.flatMap(({ fieldIds }) => fieldIds));
	const byId = new Map(section.fields.map((field) => [field.id, field]));
	const renderFields = (fields: SheetField[]) =>
		fields.map((field) => (
			<SheetFieldInput
				key={field.id}
				field={field}
				value={values[field.id]}
				lookup={(id) =>
					Object.hasOwn(values, id) ? values[id] : globalValues?.[id]
				}
				set={(next) => change({ ...values, [field.id]: next })}
			/>
		));
	return (
		<div className="grid gap-4">
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{renderFields(section.fields.filter(({ id }) => !grouped.has(id)))}
			</div>
			{groups.map((group) => (
				<fieldset
					key={group.id}
					className="grid min-w-0 gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-3"
				>
					<legend className="px-1 text-sm font-semibold">{group.name}</legend>
					{renderFields(group.fieldIds.flatMap((id) => byId.get(id) ?? []))}
				</fieldset>
			))}
		</div>
	);
}

function SheetFieldInput({
	field,
	value,
	lookup,
	set,
}: {
	field: SheetField;
	value?: SheetValues[string];
	lookup: (id: string) => SheetValues[string] | undefined;
	set: (value: SheetValues[string]) => void;
}) {
	const id = useId();
	if (field.type === "checkbox")
		return (
			<label className="flex min-h-11 cursor-pointer items-center gap-2 self-end rounded-xl border border-border px-3 text-sm">
				<input
					type="checkbox"
					checked={value === true}
					onChange={(event) => set(event.currentTarget.checked)}
					className="size-4 accent-primary"
				/>
				{field.name}
			</label>
		);
	const stringValue = typeof value === "string" ? value : "";
	if (field.type === "select")
		return (
			<FormField id={id} label={field.name}>
				<NativeSelect
					id={id}
					value={stringValue}
					onChange={(event) => set(event.currentTarget.value || null)}
				>
					<option value="">Selecionar</option>
					{field.options.map((option) => (
						<option key={option.id} value={option.id}>
							{option.name}
						</option>
					))}
				</NativeSelect>
			</FormField>
		);
	if (field.type === "text")
		return (
			<div className={field.multiline ? "sm:col-span-full" : undefined}>
				<FormField id={id} label={field.name}>
					{field.multiline ? (
						<textarea
							id={id}
							className={sheetTextarea}
							value={stringValue}
							maxLength={4000}
							onChange={(event) => set(event.currentTarget.value)}
						/>
					) : (
						<Input
							id={id}
							value={stringValue}
							maxLength={4000}
							onChange={(event) => set(event.currentTarget.value)}
						/>
					)}
				</FormField>
			</div>
		);
	const adjust = field.quickAdjust;
	const minimum = adjust?.minimum ?? 0;
	const maximum = adjust?.maximumFieldId
		? lookup(adjust.maximumFieldId)
		: adjust?.maximum;
	const numberValue = typeof value === "number" ? value : null;
	return (
		<FormField id={id} label={field.name}>
			<Input
				id={id}
				type="number"
				step="any"
				value={numberValue ?? ""}
				onChange={(event) => {
					const next = event.currentTarget.valueAsNumber;
					set(Number.isFinite(next) ? next : null);
				}}
			/>
			{adjust?.display === "slider" &&
				typeof maximum === "number" &&
				maximum > minimum && (
					<input
						type="range"
						aria-label={`Ajustar ${field.name}`}
						className="w-full accent-primary"
						min={minimum}
						max={maximum}
						step="any"
						value={Math.min(maximum, Math.max(minimum, numberValue ?? minimum))}
						onChange={(event) => set(event.currentTarget.valueAsNumber)}
					/>
				)}
		</FormField>
	);
}
