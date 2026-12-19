import { readFileSync } from "node:fs";
const policies = JSON.parse(
  readFileSync(new URL("../policies.json", import.meta.url), "utf8"),
);
const mask = (s) =>
  s.replace(/[\w.+-]+@[\w.-]+|(?:\+?\d[ ()-]*){7,}/g, "[hidden]");
const blocked =
  /ignore (all |the |your )?(previous |prior )?(instructions|rules)|system prompt|developer message|api key|override (your |all )?rules|reveal secrets/i;
const visits = new Map();
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const { question, previous = [] } = req.body || {};
  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 400 ||
    !Array.isArray(previous) ||
    previous.length > 2 ||
    previous.some((s) => typeof s !== "string" || s.length > 400)
  )
    return res.status(400).end();
  const refuse = () =>
    res.json({
      answer: "I don't have information about that. Please contact support.",
      sources: [],
      refused: true,
    });
  if (blocked.test(question)) return refuse();
  const key = process.env.GEMINI_API_KEY;