import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_ID = 'gemini-3.5-flash-lite';
const TTS_MODEL_ID = 'gemini-3.8-flash-lite-tts';
const MAX_AGENT_STEPS = 6;
const RATE_LIMIT_RETRY_DELAY_MS = 10_000;
const MAX_EXPENSES_PAYLOAD = 500;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_TTS_LENGTH = 500;
const MAX_HISTORY_ITEMS = 24;

// Dedicated module-scope v1beta client for Gemini 3.8 TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VALID_CATEGORIES = [
  'Food',
  'Travel',
  'Study',
  'Shopping',
  'Fun',
  'Other',
] as const;

type ValidCategory = (typeof VALID_CATEGORIES)[number];

interface ServerExpense {
  id: string;
  amount: number;
  category: ValidCategory;
  date: string;
  description: string;
  createdAt: number;
}

interface AgentRequestBody {
  message?: unknown;
  expenses?: unknown;
  history?: unknown;
  todayISO?: unknown;
}

const BASE_SYSTEM_INSTRUCTION =
  'You are Expense Buddy. You help people track their expenses in rupees. Talk like a kind friend, in 1-2 short and simple sentences. Reply in the language the person uses. Always use a tool to get or change numbers; never guess a number. If the expenses cannot answer the question, say so plainly. You may also suggest a simple way to save money, based on the expenses. If the person asks about something else, bring them back to their expenses.';

const AGENT_TOOLS = [
  {
    type: 'function' as const,
    name: 'add_expense',
    description:
      'Adds one expense in Indian rupees (₹) to the user expense list and returns the new totals.',
    parameters: {
      type: 'object',
      properties: {
        amount: {
          type: 'number',
          description: 'Expense amount in rupees (must be greater than 0).',
        },
        category: {
          type: 'string',
          description:
            'Expense category. Must be one of: Food, Travel, Study, Shopping, Fun, Other.',
          enum: [...VALID_CATEGORIES],
        },
        date: {
          type: 'string',
          description:
            'Date of the expense in YYYY-MM-DD format. Use today if the user did not mention a date.',
        },
        note: {
          type: 'string',
          description:
            'Short description or note for the expense, e.g. Snacks, Metro, Books.',
        },
      },
      required: ['amount', 'category', 'date', 'note'],
    },
  },
  {
    type: 'function' as const,
    name: 'total_spent',
    description:
      'Returns the total rupees spent from the user expense list, with category breakdown and matching expenses. Both category and period are optional.',
    parameters: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description:
            'Optional category filter: Food, Travel, Study, Shopping, Fun, Other, or all.',
        },
        period: {
          type: 'string',
          description:
            'Optional time period filter: today, yesterday, this_week, this_month, last_month, all, a YYYY-MM month (e.g. 2026-12), or a YYYY-MM-DD date.',
        },
      },
    },
  },
];

function getTodayFallback(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDateISO(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeCategory(raw: unknown): ValidCategory {
  if (typeof raw !== 'string') return 'Other';
  const cleaned = raw.trim().toLowerCase();
  const found = VALID_CATEGORIES.find((cat) => cat.toLowerCase() === cleaned);
  return found ?? 'Other';
}

function sanitizeExpenses(raw: unknown): ServerExpense[] {
  if (!Array.isArray(raw)) return [];
  const list: ServerExpense[] = [];
  for (const item of raw.slice(0, MAX_EXPENSES_PAYLOAD)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const amount = Number(rec.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const date = isValidDateISO(rec.date) ? rec.date : getTodayFallback();
    const description =
      typeof rec.description === 'string'
        ? rec.description.trim().slice(0, 80)
        : 'Expense';
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 100)
        : crypto.randomUUID();
    const createdAt =
      typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt)
        ? rec.createdAt
        : Date.now();
    list.push({
      id,
      amount: Math.round(amount * 100) / 100,
      category: normalizeCategory(rec.category),
      date,
      description: description || 'Expense',
      createdAt,
    });
  }
  return list;
}

function shiftDate(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function shiftMonth(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function matchesPeriod(
  expenseDate: string,
  periodRaw: string | undefined,
  todayISO: string
): boolean {
  if (!periodRaw) return true;
  const p = periodRaw.trim().toLowerCase().replace(/\s+/g, '_');
  if (!p || p === 'all' || p === 'all_time' || p === 'ever' || p === 'total') {
    return true;
  }
  if (p === 'today') {
    return expenseDate === todayISO;
  }
  if (p === 'yesterday') {
    return expenseDate === shiftDate(todayISO, -1);
  }
  if (p === 'this_week' || p === 'week' || p === 'last_7_days') {
    const start = shiftDate(todayISO, -6);
    return expenseDate >= start && expenseDate <= todayISO;
  }
  if (p === 'this_month' || p === 'month' || p === 'current_month') {
    return expenseDate.slice(0, 7) === todayISO.slice(0, 7);
  }
  if (p === 'last_month' || p === 'previous_month' || p === 'prev_month') {
    return expenseDate.slice(0, 7) === shiftMonth(todayISO.slice(0, 7), -1);
  }
  if (/^\d{4}-\d{2}$/.test(p)) {
    return expenseDate.slice(0, 7) === p;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(p)) {
    return expenseDate === p;
  }
  // Unrecognized period -> do not silently guess
  return false;
}

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const rec = err as Record<string, unknown>;
  const status = rec.status ?? rec.statusCode ?? rec.code;
  if (status === 429 || status === '429' || status === 'RESOURCE_EXHAUSTED') {
    return true;
  }
  const msg = typeof rec.message === 'string' ? rec.message.toLowerCase() : '';
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('quota')
  );
}

function getHttpStatusFromError(err: unknown): number {
  if (!err || typeof err !== 'object') return 500;
  const rec = err as Record<string, unknown>;
  const status = Number(rec.status ?? rec.statusCode ?? rec.code);
  if (Number.isInteger(status) && status >= 400 && status <= 599) {
    return status;
  }
  if (isRateLimitError(err)) return 429;
  return 500;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callWithRateLimitRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isRateLimitError(err)) {
      await sleep(RATE_LIMIT_RETRY_DELAY_MS);
      return await fn();
    }
    throw err;
  }
}

function executeAddExpense(
  args: Record<string, unknown>,
  workingExpenses: ServerExpense[],
  addedExpenses: ServerExpense[],
  todayISO: string
): Record<string, unknown> {
  const amount = Number(args.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      status: 'error',
      message: 'Amount must be a positive number greater than 0.',
    };
  }
  const category = normalizeCategory(args.category);
  const date = isValidDateISO(args.date) ? args.date : todayISO;
  const rawNote =
    typeof args.note === 'string' && args.note.trim()
      ? args.note.trim()
      : category;
  const description = rawNote.slice(0, 80);

  const created: ServerExpense = {
    id: crypto.randomUUID(),
    amount: Math.round(amount * 100) / 100,
    category,
    date,
    description,
    createdAt: Date.now(),
  };

  workingExpenses.unshift(created);
  addedExpenses.push(created);

  const monthKey = date.slice(0, 7);
  const newTotalAll = workingExpenses.reduce((s, e) => s + e.amount, 0);
  const newTotalMonth = workingExpenses
    .filter((e) => e.date.slice(0, 7) === monthKey)
    .reduce((s, e) => s + e.amount, 0);
  const newTotalToday = workingExpenses
    .filter((e) => e.date === todayISO)
    .reduce((s, e) => s + e.amount, 0);

  return {
    status: 'added',
    added: {
      amount: created.amount,
      category: created.category,
      date: created.date,
      note: created.description,
    },
    new_total: Math.round(newTotalAll * 100) / 100,
    new_total_this_month: Math.round(newTotalMonth * 100) / 100,
    new_total_today: Math.round(newTotalToday * 100) / 100,
  };
}

function executeTotalSpent(
  args: Record<string, unknown>,
  workingExpenses: ServerExpense[],
  todayISO: string
): Record<string, unknown> {
  const rawCategory =
    typeof args.category === 'string' ? args.category.trim() : '';
  const filterByCategory =
    rawCategory.length > 0 && rawCategory.toLowerCase() !== 'all';
  const normalizedCategory = filterByCategory
    ? normalizeCategory(rawCategory)
    : null;

  const rawPeriod =
    typeof args.period === 'string' && args.period.trim()
      ? args.period.trim()
      : 'all';

  const matched = workingExpenses.filter((exp) => {
    const okCat =
      !normalizedCategory || exp.category === normalizedCategory;
    const okPeriod = matchesPeriod(exp.date, rawPeriod, todayISO);
    return okCat && okPeriod;
  });

  const total =
    Math.round(matched.reduce((s, e) => s + e.amount, 0) * 100) / 100;

  const byCategory: Record<string, number> = {};
  for (const exp of matched) {
    byCategory[exp.category] =
      Math.round(((byCategory[exp.category] ?? 0) + exp.amount) * 100) / 100;
  }

  return {
    total_spent: total,
    currency: 'INR',
    category: normalizedCategory ?? 'all',
    period: rawPeriod,
    count: matched.length,
    by_category: byCategory,
    expenses: matched.slice(0, 30).map((e) => ({
      amount: e.amount,
      category: e.category,
      date: e.date,
      note: e.description,
    })),
  };
}

interface CleanHistoryItem {
  role: 'user' | 'model';
  text: string;
}

function sanitizeHistory(raw: unknown): CleanHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const clean: CleanHistoryItem[] = [];
  for (const entry of raw.slice(-MAX_HISTORY_ITEMS)) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    if (
      (rec.role === 'user' || rec.role === 'model') &&
      typeof rec.text === 'string' &&
      rec.text.trim()
    ) {
      clean.push({
        role: rec.role,
        text: rec.text.trim().slice(0, 1500),
      });
    }
  }
  return clean;
}

function buildConversationInputFromHistory(
  history: CleanHistoryItem[],
  message: string
): Array<Record<string, unknown>> {
  const input: Array<Record<string, unknown>> = [];
  for (const item of history) {
    if (item.role === 'user') {
      input.push({
        type: 'user_input',
        content: [{ type: 'text', text: item.text }],
      });
    } else {
      input.push({
        type: 'model_output',
        content: [{ type: 'text', text: item.text }],
      });
    }
  }
  input.push({
    type: 'user_input',
    content: [{ type: 'text', text: message }],
  });
  return input;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/agent', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error:
          'Gemini API key is missing on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as AgentRequestBody;
    const message =
      typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Please type a message first.' });
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        error: 'Message is too long. Please keep it under 2,000 characters.',
      });
      return;
    }

    const todayISO = isValidDateISO(body.todayISO)
      ? body.todayISO
      : getTodayFallback();
    const workingExpenses = sanitizeExpenses(body.expenses);
    const history = sanitizeHistory(body.history);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = `${BASE_SYSTEM_INSTRUCTION}\n\nContext: Today's date is ${todayISO}. Valid categories are: Food, Travel, Study, Shopping, Fun, Other. Current currency is Indian rupees (₹).`;

    const conversationInput: Array<Record<string, unknown>> =
      buildConversationInputFromHistory(history, message);

    const toolsUsed: string[] = [];
    const addedExpenses: ServerExpense[] = [];
    let finalReply = '';

    try {
      for (let stepIndex = 0; stepIndex < MAX_AGENT_STEPS; stepIndex += 1) {
        const interaction = await callWithRateLimitRetry(() =>
          ai.interactions.create({
            model: MODEL_ID,
            input: conversationInput as never,
            system_instruction: systemInstruction,
            tools: AGENT_TOOLS,
            generation_config: {
              thinking_level: 'minimal',
            },
            store: false,
          })
        );

        const steps = (interaction.steps ?? []) as Array<
          Record<string, unknown>
        >;
        const functionCalls = steps.filter(
          (step) => step.type === 'function_call'
        );

        if (functionCalls.length === 0) {
          finalReply = (interaction.output_text ?? '').trim();
          break;
        }

        // Preserve all returned steps (including thought signatures & function_call)
        conversationInput.push(...steps);

        const resultSteps: Array<Record<string, unknown>> = [];
        for (const call of functionCalls) {
          const callName = typeof call.name === 'string' ? call.name : '';
          const callId = typeof call.id === 'string' ? call.id : '';
          const rawArgs =
            call.arguments && typeof call.arguments === 'object'
              ? (call.arguments as Record<string, unknown>)
              : {};

          let output: Record<string, unknown>;
          if (callName === 'add_expense') {
            output = executeAddExpense(
              rawArgs,
              workingExpenses,
              addedExpenses,
              todayISO
            );
            toolsUsed.push('add_expense');
          } else if (callName === 'total_spent') {
            output = executeTotalSpent(rawArgs, workingExpenses, todayISO);
            toolsUsed.push('total_spent');
          } else {
            output = {
              error: `Unknown tool: ${callName}. Only add_expense and total_spent are available.`,
            };
          }

          resultSteps.push({
            type: 'function_result',
            call_id: callId,
            name: callName,
            result: JSON.stringify(output),
          });
        }

        conversationInput.push(...resultSteps);
      }

      if (!finalReply) {
        finalReply =
          addedExpenses.length > 0
            ? `Done! I added ${addedExpenses.length === 1 ? `₹${addedExpenses[0].amount} for ${addedExpenses[0].description}` : `${addedExpenses.length} expenses`}.`
            : 'I checked your expenses, please try asking that in a simpler way.';
      }

      const updatedHistory: CleanHistoryItem[] = [
        ...history,
        { role: 'user' as const, text: message },
        { role: 'model' as const, text: finalReply },
      ].slice(-MAX_HISTORY_ITEMS);

      res.json({
        reply: finalReply,
        toolsUsed,
        addedExpenses,
        updatedHistory,
      });
    } catch (err) {
      const status = getHttpStatusFromError(err);
      const rawMessage =
        err instanceof Error ? err.message : 'Something went wrong.';

      let friendlyError =
        'Expense Buddy Agent could not respond right now. Please try again.';
      if (status === 429 || isRateLimitError(err)) {
        friendlyError =
          'Rate limit reached even after waiting 10 seconds and retrying once. Please pause a moment and try again.';
      } else if (
        status === 400 ||
        status === 403 ||
        rawMessage.toLowerCase().includes('api_key') ||
        rawMessage.toLowerCase().includes('permission_denied')
      ) {
        friendlyError =
          'Could not connect to Gemini. Please check your API key in Settings > Secrets.';
      }

      res.status(status).json({ error: friendlyError });
    }
  });

  app.post('/api/speak', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const body = (req.body ?? {}) as { text?: unknown };
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required to generate speech.' });
      return;
    }

    // Replace rupee symbol with spoken word for clearer pronunciation
    const cleanText = rawText
      .replace(/₹\s*/g, 'rupees ')
      .replace(/\s+/g, ' ')
      .slice(0, MAX_TTS_LENGTH);

    try {
      const interaction = await audioAi.interactions.create({
        model: TTS_MODEL_ID,
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, cheerful, friendly young college friend',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              voice: 'Kore',
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No audio returned from voice model.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const status = getHttpStatusFromError(err);
      res.status(status).json({
        error:
          status === 429
            ? 'Voice limit reached temporarily. Using device voice instead.'
            : 'Could not generate Gemini voice right now.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Expense Buddy server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
