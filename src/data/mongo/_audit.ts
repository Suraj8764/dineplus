import mongoose from "mongoose";
import "@/models";
import { entities } from "../schema";
import { stampsOf, type FieldMeta } from "../fields";

for (const [name, entity] of Object.entries(entities)) {
  const model = mongoose.models[entity.model];
  if (!model) {
    console.log(`${name}: MODEL MISSING`);
    continue;
  }
  const schema = model.schema;
  const issues: string[] = [];
  const opts = schema.options as { timestamps?: unknown; minimize?: boolean };
  const hasTs = Boolean(opts.timestamps);
  if ((entity.timestamps !== "none") !== hasTs) issues.push(`timestamps registry=${entity.timestamps} model=${JSON.stringify(opts.timestamps)}`);
  if (opts.timestamps && typeof opts.timestamps === "object") issues.push(`timestamps opts ${JSON.stringify(opts.timestamps)}`);
  for (const [key, meta] of Object.entries(entity.fields) as [string, FieldMeta][]) {
    const p = schema.path(key) as {
      instance: string;
      isRequired?: boolean | (() => boolean);
      enumValues?: string[];
      caster?: { instance?: string };
      $isSingleNested?: boolean;
      options?: Record<string, unknown>;
    } | undefined;
    if (!p) {
      issues.push(`${key}: missing in model`);
      continue;
    }
    const inst: string = p.instance;
    const isOid = inst === "ObjectId" || inst === "ObjectID";
    if (meta.kind === "id" && !isOid) issues.push(`${key}: registry id, model ${inst}`);
    if (meta.kind === "ids" && !(inst === "Array" && p.caster?.instance?.startsWith("ObjectId"))) issues.push(`${key}: registry ids, model ${inst}/${p.caster?.instance}`);
    if (meta.kind === "str" && inst !== "String") issues.push(`${key}: registry str, model ${inst}`);
    if ((meta.kind === "int" || meta.kind === "num") && inst !== "Number") issues.push(`${key}: registry num, model ${inst}`);
    if (meta.kind === "bool" && inst !== "Boolean") issues.push(`${key}: registry bool, model ${inst}`);
    if (meta.kind === "date" && inst !== "Date") issues.push(`${key}: registry date, model ${inst}`);
    if (meta.kind === "strs" && !(inst === "Array" && p.caster?.instance === "String")) issues.push(`${key}: registry strs, model ${inst}`);
    if (meta.kind === "json" && !["Mixed", "Array", "Embedded", "Subdocument", "DocumentArray", "Map"].includes(inst) && p.$isSingleNested !== true) issues.push(`${key}: json, model ${inst}`);
    const req = p.isRequired === true || typeof p.isRequired === "function";
    const regRequired = !meta.optional && !meta.hasDefault;
    if (req && !regRequired) issues.push(`${key}: model REQUIRED but registry optional/default`);
    if (p.enumValues && p.enumValues.length) issues.push(`${key}: enum ${p.enumValues.join("|")}`);
    if (p.options?.lowercase !== undefined && !meta.transforms.includes("lower")) issues.push(`${key}: model lowercase, registry none`);
    if (p.options?.uppercase !== undefined && !meta.transforms.includes("upper")) issues.push(`${key}: model uppercase, registry none`);
    if (p.options?.trim !== undefined && !meta.transforms.includes("trim")) issues.push(`${key}: model trim, registry none`);
    if (p.options?.unique && !meta.isUnique) issues.push(`${key}: model unique, registry not`);
    if (!meta.isUnique && !p.options?.unique && meta.isUnique) issues.push(`${key}: registry unique`);
    if (p.options?.min !== undefined || p.options?.max !== undefined || p.options?.maxlength !== undefined) issues.push(`${key}: constraints min=${p.options.min} max=${p.options.max} maxlength=${p.options.maxlength}`);
    if (p.options?.default !== undefined && !meta.hasDefault) issues.push(`${key}: model default ${JSON.stringify(p.options.default)} but registry none`);
    if (p.options?.default !== undefined && meta.hasDefault && typeof p.options.default !== "function" && typeof meta.defaultValue !== "function" && JSON.stringify(p.options.default) !== JSON.stringify(meta.defaultValue)) issues.push(`${key}: default model=${JSON.stringify(p.options.default)} registry=${JSON.stringify(meta.defaultValue)}`);
  }
  const known = new Set(["_id", "__v", ...Object.keys(entity.fields), ...stampsOf(entity)]);
  for (const p of Object.keys(schema.paths)) {
    const top = p.split(".")[0];
    if (!known.has(top)) issues.push(`${p}: model path not in registry`);
  }
  console.log(`${name} (${entity.model}):${issues.length ? "\n  " + issues.join("\n  ") : " ok"}`);
}
