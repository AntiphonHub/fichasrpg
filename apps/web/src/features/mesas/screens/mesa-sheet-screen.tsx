import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthApiError, authErrorMessage } from "@/features/auth/auth-api";
import { FormField } from "@/features/auth/components/form-field";
import { BackToMesas, mesaPageClass } from "../components/mesa-page";
import { MesaSheetFields } from "../components/mesa-sheet-fields";
import { MesaSheetInventory } from "../components/mesa-sheet-inventory";
import type { MesaDetails } from "../mesas-api";
import { type MesaSheet, sheetFormSchema } from "../schemas/mesa-sheet.schema";

export function MesaSheetScreen({
	mesa,
	sheet,
	error,
	onSave,
	onReload,
}: {
	mesa: MesaDetails;
	sheet: MesaSheet;
	error: unknown;
	onSave: (sheet: MesaSheet) => Promise<MesaSheet>;
	onReload: () => void;
}) {
	const reducedMotion = useReducedMotion();
	const [notice, setNotice] = useState("");
	const form = useForm({
		resolver: zodResolver(sheetFormSchema),
		defaultValues: sheet,
	});
	const fields = useWatch({ control: form.control, name: "values" });
	const { errors, isSubmitting } = form.formState;
	const sections = mesa.system.sections;
	const needsReload =
		error instanceof AuthApiError && error.code === "SHEET_REVISION_CONFLICT";
	return (
		<motion.section
			aria-labelledby="sheet-title"
			className={mesaPageClass}
			initial={reducedMotion ? false : { opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.2 }}
		>
			<BackToMesas />
			<header className="grid gap-2">
				<h2 id="sheet-title" className="text-2xl font-semibold tracking-tight">
					{sheet.revision === 0 ? "Criar personagem" : "Seu personagem"}
				</h2>
				<p className="text-sm text-muted-foreground">{mesa.system.name}</p>
			</header>
			<FormProvider {...form}>
				<form
					className="grid gap-5"
					noValidate
					onSubmit={form.handleSubmit(
						async (input) => {
							setNotice("");
							try {
								const saved = await onSave(input);
								form.reset(saved);
								setNotice("Ficha salva.");
							} catch {
								// A rota mantém o erro da requisição para exibição.
							}
						},
						() => setNotice("Confira os campos destacados na ficha."),
					)}
				>
					<fieldset disabled={isSubmitting} className="grid min-w-0 gap-5">
						<div className="flex flex-wrap items-end justify-between gap-3">
							<div className="w-full max-w-md">
								<FormField
									id="sheet-character-name"
									label="Nome do personagem"
									error={errors.name?.message}
								>
									<Input
										id="sheet-character-name"
										maxLength={120}
										{...form.register("name")}
									/>
								</FormField>
							</div>
							<Button type="submit" disabled={isSubmitting || needsReload}>
								{isSubmitting ? "Salvando…" : "Salvar ficha"}
							</Button>
						</div>
						{sections.map((section, index) => (
							<details
								key={section.id}
								open={index === 0}
								className="group min-w-0 rounded-xl border border-border bg-background"
							>
								<summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 font-semibold [&::-webkit-details-marker]:hidden">
									{section.name}
									<ChevronDown
										aria-hidden="true"
										className="size-4 shrink-0 group-open:rotate-180"
									/>
								</summary>
								<div className="border-t border-border p-4">
									{section.repeatable ? (
										<Controller
											name="rows"
											control={form.control}
											render={({ field }) => {
												const rows = field.value[section.id] ?? [];
												const change = (next: typeof rows) =>
													field.onChange({
														...field.value,
														[section.id]: next,
													});
												return (
													<div className="grid gap-4">
														{rows.map((row, rowIndex) => (
															<fieldset
																key={row.id}
																className="grid min-w-0 gap-3 border-b border-border pb-3"
															>
																<legend className="text-sm text-muted-foreground">
																	{section.name} · {rowIndex + 1}
																</legend>
																<MesaSheetFields
																	section={section}
																	values={row.values}
																	globalValues={fields}
																	change={(values) =>
																		change(
																			rows.map((entry) =>
																				entry.id === row.id
																					? { ...entry, values }
																					: entry,
																			),
																		)
																	}
																/>
																<Button
																	variant="ghost"
																	type="button"
																	className="w-fit"
																	onClick={() =>
																		change(
																			rows.filter(
																				(entry) => entry.id !== row.id,
																			),
																		)
																	}
																>
																	<Trash2 aria-hidden="true" /> Remover entrada
																</Button>
															</fieldset>
														))}
														<Button
															variant="outline"
															type="button"
															className="w-fit"
															disabled={rows.length >= 100}
															onClick={() => {
																const values = Object.fromEntries(
																	section.fields.flatMap((item) =>
																		item.defaultValue === undefined
																			? []
																			: [[item.id, item.defaultValue]],
																	),
																);
																change([
																	...rows,
																	{ id: crypto.randomUUID(), values },
																]);
															}}
														>
															<Plus aria-hidden="true" /> Adicionar entrada
														</Button>
													</div>
												);
											}}
										/>
									) : (
										<Controller
											name="values"
											control={form.control}
											render={({ field }) => (
												<MesaSheetFields
													section={section}
													values={field.value}
													change={field.onChange}
												/>
											)}
										/>
									)}
								</div>
							</details>
						))}
						<MesaSheetInventory />
					</fieldset>
					<div className="flex flex-wrap items-center gap-3">
						<Button type="submit" disabled={isSubmitting || needsReload}>
							{isSubmitting ? "Salvando…" : "Salvar ficha"}
						</Button>
						<output className="text-sm text-muted-foreground">{notice}</output>
						{error != null && (
							<p role="alert" className="text-sm text-destructive">
								{authErrorMessage(error)}
							</p>
						)}
						{needsReload && (
							<Button type="button" variant="outline" onClick={onReload}>
								Descartar alterações e recarregar
							</Button>
						)}
					</div>
				</form>
			</FormProvider>
		</motion.section>
	);
}
