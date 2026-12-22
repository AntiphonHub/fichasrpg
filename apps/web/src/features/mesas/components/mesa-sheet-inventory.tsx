import { Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/features/auth/components/form-field";
import type { MesaSheet } from "../schemas/mesa-sheet.schema";
import { sheetTextarea } from "./mesa-sheet-fields";

export function MesaSheetInventory() {
	const id = useId();
	const {
		register,
		control,
		formState: { errors },
	} = useFormContext<MesaSheet>();
	const { fields, append, remove } = useFieldArray({
		name: "inventory",
		control,
	});
	return (
		<section
			aria-labelledby={`${id}-inventory`}
			className="grid gap-4 border-t border-border pt-5"
		>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h3 id={`${id}-inventory`} className="text-lg font-semibold">
					Inventário
				</h3>
				<Button
					type="button"
					variant="outline"
					disabled={fields.length >= 100}
					onClick={() =>
						append(
							{ id: crypto.randomUUID(), name: "", quantity: 1, notes: "" },
							{ focusName: `inventory.${fields.length}.name` },
						)
					}
				>
					<Plus aria-hidden="true" /> Adicionar item
				</Button>
			</div>
			{fields.length === 0 && (
				<p className="text-sm text-muted-foreground">
					Nenhum item no inventário.
				</p>
			)}
			{fields.map((item, index) => (
				<fieldset
					key={item.id}
					className="grid min-w-0 gap-3 rounded-xl border border-border bg-background p-4"
				>
					<legend className="sr-only">Item {index + 1}</legend>
					<div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
						<FormField
							id={`${id}-${index}-name`}
							label="Nome do item"
							error={errors.inventory?.[index]?.name?.message}
						>
							<Input
								id={`${id}-${index}-name`}
								maxLength={120}
								{...register(`inventory.${index}.name`)}
							/>
						</FormField>
						<FormField
							id={`${id}-${index}-quantity`}
							label="Quantidade"
							error={errors.inventory?.[index]?.quantity?.message}
						>
							<Input
								id={`${id}-${index}-quantity`}
								type="number"
								min={1}
								max={99999}
								{...register(`inventory.${index}.quantity`, {
									valueAsNumber: true,
								})}
							/>
						</FormField>
					</div>
					<FormField id={`${id}-${index}-notes`} label="Notas">
						<textarea
							id={`${id}-${index}-notes`}
							maxLength={1000}
							className={sheetTextarea}
							{...register(`inventory.${index}.notes`)}
						/>
					</FormField>
					<Button
						type="button"
						variant="ghost"
						className="w-fit"
						onClick={() => remove(index)}
						aria-label={`Remover item ${index + 1}`}
					>
						<Trash2 aria-hidden="true" /> Remover item
					</Button>
				</fieldset>
			))}
		</section>
	);
}
