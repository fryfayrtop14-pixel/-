import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// Explicit Egyptian Arabic profanity patterns split by risk of substring false positives
const STRONG_PROFANITY_PATTERNS = [
  /كسم/,
  /متناك/,
  /شرموط/,
  /معرص/,
  /منيوك/,
  /يابنال/,
  /قحب/,
  /ك[سص]+م/,
  /kosom/i,
  /sharmoot/i,
  /sharmot/i,
  /metnak/i,
  /manyak/i,
];

// Ambiguous short words MUST match as standalone words only (prevents false bans on دخول, صباحا, احاسيس, etc.)
const STANDALONE_PROFANITY_WORDS = new Set([
  'احا',
  'أحا',
  'خول',
  'عرص',
  'زبر',
  'لبوه',
  'لبوة',
  'وسخ',
  'وسخه',
  'وسخة',
  'a7a',
  'khawal',
  '3ars',
  'aars',
  'fuck',
  'fucker',
  'fucking',
  'bitch',
]);

function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0640]/g, '')
    .replace(/[.\-_*+~`'،,!?؟()[\]{}]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/أ|إ|آ/g, 'ا')
    .replace(/ة/g, 'ه')
    .trim();
}

function normalizeForSafety(text: string): string {
  return normalizeWord(text.replace(/\s+/g, ''));
}

function containsProfanity(text: string): boolean {
  const spaced = text.toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').trim();
  const compact = normalizeForSafety(text);

  // 1) Strong unambiguous slurs can be checked on compact string to catch obfuscation like "ك س م"
  if (STRONG_PROFANITY_PATTERNS.some((re) => re.test(spaced) || re.test(compact))) {
    return true;
  }

  // 2) Short/ambiguous words ONLY match as exact standalone tokens or obvious single-letter obfuscation
  const tokens = spaced
    .split(/\s+/)
    .map((t) => normalizeWord(t))
    .filter(Boolean);

  for (const tok of tokens) {
    if (STANDALONE_PROFANITY_WORDS.has(tok)) return true;
    // Strip common Arabic prefix "يا" only when followed by an exact slur (e.g. "ياخول")
    if (tok.startsWith('يا') && tok.length > 2 && STANDALONE_PROFANITY_WORDS.has(tok.slice(2))) {
      return true;
    }
  }

  return false;
}

const ONLINE_FORBIDDEN_PHRASES = [
  'اللي قاعدين',
  'في القاعدة',
  'قاعدين معاك',
  'اللي جنبك',
  'اللي قدامك',
  'حد جنبك',
  'واحد من الموجودين',
  'من الموجودين',
  'حضن',
  'بوس',
  'امسك',
  'اضرب',
  'المس',
  'تليفون اللي جنبك',
  'اقلب تليفونك',
  'ادي موبايلك',
];

const SAFETY_FORBIDDEN_PHRASES = [
  'اقلع',
  'اتعرى',
  'صورك العارية',
  'فلوس',
  'حوّل فلوس',
  'انشر صورتك',
  'رقمك السري',
  'الباسورد',
  'كلمة السر',
  'عور نفسك',
  'اقتل',
];

function violatesOnlineConstraint(text: string): boolean {
  return ONLINE_FORBIDDEN_PHRASES.some((phrase) => text.includes(phrase));
}

function violatesSafety(text: string): boolean {
  return SAFETY_FORBIDDEN_PHRASES.some((phrase) => text.includes(phrase));
}

function tokenizeArabic(text: string): Set<string> {
  const stopWords = new Set(['في', 'من', 'على', 'عن', 'اللي', 'ايه', 'إيه', 'لو', 'يا', 'او', 'أو', 'مع', 'كل', 'ده', 'دي', 'مين', 'هو', 'هي', 'انت', 'إنت', 'انك', 'إنك', 'مره', 'مرة', 'اكتر', 'أكتر', 'واحد', 'حاجه', 'حاجة']);
  const words = normalizeForSafety(text.replace(/[.,!?؟،:"'()]/g, ' '))
    ? text
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0640]/g, '')
        .replace(/[.,!?؟،:"'()]/g, ' ')
        .replace(/أ|إ|آ/g, 'ا')
        .replace(/ة/g, 'ه')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !stopWords.has(w))
    : [];
  return new Set(words);
}

function isTooSimilar(candidate: string, excluded: string[]): boolean {
  const cNorm = normalizeForSafety(candidate);
  const cTokens = tokenizeArabic(candidate);
  for (const prev of excluded) {
    if (normalizeForSafety(prev) === cNorm) return true;
    if (cTokens.size >= 4) {
      const pTokens = tokenizeArabic(prev);
      if (pTokens.size === 0) continue;
      let shared = 0;
      cTokens.forEach((t) => {
        if (pTokens.has(t)) shared++;
      });
      const ratio = shared / Math.min(cTokens.size, pTokens.size);
      if (ratio >= 0.72) return true;
    }
  }
  return false;
}

const ANGLE_POOL = [
  'موقف قديم مضحك',
  'عادة يومية في البيت أو الخروج',
  'قرار مفاجئ في لحظة حماس',
  'اعتراف صغير عمرك ما قلته',
  'موقف على السوشيال ميديا أو الواتساب',
  'تحدي تمثيلي خفيف الدم',
  'مقارنة طريفة بين أول انطباع والواقع',
  'سؤال ذكي يكشف رد فعلك وقت الزنقة',
  'أكتر كذبة بيضة نجحت معاك',
  'رسالة كان نفسك تمسحها قبل ما تتبعت',
  'موقف سفر أو مواصلات غريب',
  'أكتر حاجة بتغيّر مودك في ثانية',
  'اختيار صعب بين حاجتين بتحبهم',
  'سر صغير من أيام الدراسة أو الشغل',
  'حاجة كنت فاهمها غلط لسنين',
  'أول انطباع غريب عن شخص قريب منك',
  'موقف في عزومة أو مطعم مش هتنساه',
  'حلم أو هدف مجنون بتفكر فيه سراً',
  'لحظة صمت محرجة عدت بضحك',
  'عادة بتعملها أول ما تصحى من النوم',
  'تصرف غريب بتعمله لما تكون متوتر',
  'سر من محادثاتك القديمة',
  'موقف خجلت فيه قدام ناس غريبة',
  'أكتر حاجة بتخاف تفوتك',
  'موقف مضحك مع الجيران أو العيلة',
  'أكلة أو مشروب مستحيل تتخلى عنه',
  'فيلم أو أغنية بتفكرك بموقف خاص',
  'شخص غيرت رأيك فيه 180 درجة',
  'أكتر تطبيق بتضيع وقتك عليه',
  'تحدي سرعة بديهة ومفاجأة',
  'سيناريو خيالي لو صحيت لقيت معاك مليون جنيه',
  'أكتر قرار ندمت عليه بس ضحكتك بعدين',
  'موقف في أول يوم شغل أو كلية',
  'أغرب طلب حد طلبه منك',
  'رسالة صوتية غلط بعتها لحد',
];

const MOOD_POOL = [
  'مفاجئ',
  'كوميدي',
  'ذكي',
  'عميق شوية',
  'سريع وحماسي',
  'غير متوقع',
  'ساخر بلطافة',
  'درامي مضحك',
  'جريء ومشوق',
  'خفيف الظل',
];

function buildGenerationPrompts(params: {
  mode: 'offline' | 'online';
  playType: 'chat' | 'video';
  type: 'truth' | 'dare';
  level: 'normal' | 'embarrassing' | 'very_embarrassing_18' | 'married_18';
  currentPlayer: string;
  playerNames: string[];
  recentExcluded: string[];
  round: number;
  count: number;
}) {
  const { mode, playType, type, level, currentPlayer, playerNames, recentExcluded, round, count } = params;
  const levelDesc =
    level === 'normal'
      ? 'عادية وخفيفة ومضحكة ومناسبة للتعارف والضحك'
      : level === 'embarrassing'
        ? 'محرجة شوية ومليانة مواقف طريفة وأسرار خفيفة تكشف الشخصية'
        : level === 'married_18'
          ? 'كبار ومتزوجين 18+: أسئلة وعقاب طريفة وصريحة عن الجواز والعلاقة الزوجية والبيت والمسؤوليات اليومية والغيرة والخناقات اللطيفة، من غير أي محتوى جنسي صريح إطلاقاً'
          : 'محرجة جداً وجريئة للكبار 18+ (من غير أي محتوى جنسي صريح أو تعرّي أو إساءة إطلاقاً — جريئة اجتماعياً وعاطفياً ومحرجة جداً بس!)';

  const safeNames = Array.isArray(playerNames)
    ? playerNames.filter((n) => typeof n === 'string' && n.trim().length > 0).slice(0, 10)
    : [];

  const randomAngle = ANGLE_POOL[Math.floor(Math.random() * ANGLE_POOL.length)];
  const randomAngle2 = ANGLE_POOL[Math.floor(Math.random() * ANGLE_POOL.length)];
  const randomMood = MOOD_POOL[Math.floor(Math.random() * MOOD_POOL.length)];
  const nonce = Math.floor(100000 + Math.random() * 899999);

  const modeRules =
    mode === 'offline'
      ? `الوضع: أوفلاين (اللاعبين كلهم قاعدين مع بعض في مكان واحد وعلى موبايل واحد).
مسموح تسأل أو تطلب عقاب عن اللي قاعدين، زي "مين في القاعدة أكتر واحد بيعمل كذا؟" أو "قلّد واحد من اللي قاعدين".
أسماء اللاعبين الموجودين: ${safeNames.join('، ') || currentPlayer}.`
      : playType === 'video'
        ? `الوضع: أونلاين كاميرا فيديو (كل لاعب في بيته بيتكلم لايف بالكاميرا).
ممنوع منعاً باتاً أي سؤال أو عقاب فيه: "اللي قاعدين"، "في القاعدة"، "اللي جنبك"، "اللي قدامك"، لمس، حضن، بوس، تبديل موبايل، أو أي حاجة تحتاج حد جنبك!
الأسئلة تكون عن اللاعب "${currentPlayer}" نفسه أو عن أسماء لاعبي الغرفة (${safeNames.join('، ') || currentPlayer}) بشكل افتراضي.
والعقاب لازم يتنفذ قدام الكاميرا بأسلوب مرح وآمن (مثلاً: اعمل ريكشن بوشك، قلّد مذيع نشرة أخبار، احكي موقف كإنك في فيلم أكشن، غنّي مقطع بجدية).`
        : `الوضع: أونلاين شات كتابي (كل لاعب في بيته بيكتب رسايل في الشات فقط بدون كاميرا).
ممنوع منعاً باتاً أي سؤال أو عقاب فيه: "اللي قاعدين"، "في القاعدة"، "اللي جنبك"، "اللي قدامك"، لمس، حضن، بوس، أو أي طلب محتاج كاميرا أو حد جنبك!
الأسئلة تكون عن اللاعب "${currentPlayer}" نفسه أو عن أسماء لاعبي الغرفة (${safeNames.join('، ') || currentPlayer}).
والعقاب لازم يتنفذ بالكتابة جوه الشات (مثلاً: اكتب رسالة مدح درامية للاعب، احكي موقفك بإيموجيز فقط، جاوب الجملة الجاية بقافية، اكتب اعتراف مضحك).`;

  const systemInstruction = `أنت أفضل كاتب ألعاب مصري ذكي ودمه خفيف، تكتب أسئلة وعقاب لا متناهية وجديدة تماماً للعبة "مفيش هروب" باللهجة المصرية الأصيلة الطبيعية (بدون فصحى جامدة أو ركاكة).
المستوى المطلوب: ${levelDesc}.
${modeRules}
قواعد أمان وتنويع صارمة جداً:
- ممنوع أي محتوى جنسي صريح أو تعرّي أو إيحاءات خادشة.
- ممنوع أي خطر أو أذى نفسي أو جسدي أو إهانة أو تنمر.
- ممنوع طلب فلوس أو نشر صور أو بيانات خاصة أو باسوردات أو مقالب بأرقام حقيقية.
- ممنوع تكرار أي سؤال أو حتى فكرة مشابهة للقائمة الممنوعة — لازم كل كارت يكون مبتكر ومختلف تماماً في البداية والموضوع!
- استخدم جمل قصيرة ومباشرة تخلي اللاعب يضحك أو يتفاجئ فعلاً (مفيش هروب!).`;

  const kindText =
    type === 'truth'
      ? `اكتب ${count === 1 ? 'سؤال صراحة واحد جديد ومبتكر' : `${count} أسئلة صراحة مختلفة تماماً`} باللهجة المصرية بطابع ${randomMood} (زوايا إلهام: ${randomAngle}، ${randomAngle2}، الجولة: ${round}، كود التنوع: ${nonce}).`
      : `اكتب ${count === 1 ? 'عقاب واحد جديد صعب ومضحك وشيّق' : `${count} عقوبات مختلفة تماماً صعبة ومضحكة وشيقة`} باللهجة المصرية بطابع ${randomMood} يتنفذ في أقل من دقيقة (زوايا إلهام: ${randomAngle}، ${randomAngle2}، الجولة: ${round}، كود التنوع: ${nonce}).`;

  const userPrompt = `${kindText}
الدور على اللاعب: ${currentPlayer}.
${recentExcluded.length > 0 ? `أسئلة/عقاب استخدمناها قبل كده وممنوع تكرارها أو تكرار فكرتها نهائياً:\n- ${recentExcluded.join('\n- ')}` : ''}`;

  return { systemInstruction, userPrompt };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiReady: Boolean(ai) });
});

app.post('/api/generate-card', async (req, res) => {
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_NOT_CONFIGURED', message: 'الذكاء الاصطناعي غير متاح حالياً.' });
    return;
  }

  const {
    mode = 'offline',
    playType = 'chat',
    type = 'truth',
    level = 'normal',
    currentPlayer = 'اللاعب',
    playerNames = [],
    excludeList = [],
    round = 1,
  } = req.body as {
    mode?: 'offline' | 'online';
    playType?: 'chat' | 'video';
    type?: 'truth' | 'dare';
    level?: 'normal' | 'embarrassing' | 'very_embarrassing_18' | 'married_18';
    currentPlayer?: string;
    playerNames?: string[];
    excludeList?: string[];
    round?: number;
  };

  const recentExcluded = Array.isArray(excludeList)
    ? excludeList.filter((s) => typeof s === 'string').slice(-80)
    : [];

  const { systemInstruction, userPrompt } = buildGenerationPrompts({
    mode,
    playType,
    type,
    level,
    currentPlayer,
    playerNames: Array.isArray(playerNames) ? playerNames : [],
    recentExcluded,
    round,
    count: 1,
  });

  try {
    let generatedText = '';
    let seconds = type === 'dare' ? 45 : 0;

    for (let attempt = 0; attempt < 3; attempt++) {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input:
          attempt === 0
            ? userPrompt
            : `${userPrompt}\nتنبيه مهم (${attempt}): اكتب فكرة جديدة كلياً ومختلفة في البداية والموضوع عن كل الأمثلة السابقة، وتجنب أي عبارة عن القاعدة أو اللمس أو الأفعال الخطيرة أو الجنسية.`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              seconds: { type: 'integer' },
            },
            required: ['text', 'seconds'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || '';
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { text?: string; seconds?: number };
      const candidate = (parsed.text || '').trim();
      if (!candidate || candidate.length < 8 || candidate.length > 380) continue;
      if (containsProfanity(candidate) || violatesSafety(candidate)) continue;
      if (mode === 'online' && violatesOnlineConstraint(candidate)) continue;
      if (isTooSimilar(candidate, recentExcluded)) continue;

      generatedText = candidate;
      if (type === 'dare' && typeof parsed.seconds === 'number') {
        seconds = Math.min(90, Math.max(30, Math.round(parsed.seconds)));
      }
      break;
    }

    if (!generatedText) {
      res.status(422).json({ error: 'NO_VALID_CARD', message: 'تعذر توليد بطاقة مطابقة لقواعد الأمان.' });
      return;
    }

    res.json({ text: generatedText, seconds, source: 'ai' });
  } catch (err) {
    console.error('Gemini generate-card error:', err);
    res.status(500).json({ error: 'GENERATION_FAILED', message: 'تعذر الاتصال بخدمة التوليد الذكي.' });
  }
});

app.post('/api/generate-batch', async (req, res) => {
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_NOT_CONFIGURED', cards: [] });
    return;
  }

  const {
    mode = 'offline',
    playType = 'chat',
    type = 'truth',
    level = 'normal',
    currentPlayer = 'اللاعب',
    playerNames = [],
    excludeList = [],
    round = 1,
    count = 5,
  } = req.body as {
    mode?: 'offline' | 'online';
    playType?: 'chat' | 'video';
    type?: 'truth' | 'dare';
    level?: 'normal' | 'embarrassing' | 'very_embarrassing_18' | 'married_18';
    currentPlayer?: string;
    playerNames?: string[];
    excludeList?: string[];
    round?: number;
    count?: number;
  };

  const safeCount = Math.min(6, Math.max(2, Number(count) || 5));
  const recentExcluded = Array.isArray(excludeList)
    ? excludeList.filter((s) => typeof s === 'string').slice(-80)
    : [];

  const { systemInstruction, userPrompt } = buildGenerationPrompts({
    mode,
    playType,
    type,
    level,
    currentPlayer,
    playerNames: Array.isArray(playerNames) ? playerNames : [],
    recentExcluded,
    round,
    count: safeCount,
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `${userPrompt}\nأعد النتيجة كـ JSON فيه مصفوفة cards بحيث كل عنصر يحتوي على text و seconds (من 30 إلى 90 لو عقاب، أو 0 لو سؤال).`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            cards: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  text: { type: 'string' },
                  seconds: { type: 'integer' },
                },
                required: ['text', 'seconds'],
              },
            },
          },
          required: ['cards'],
        },
      },
      store: false,
    });

    const raw = interaction.output_text?.trim() || '{"cards":[]}';
    const parsed = JSON.parse(raw) as { cards?: Array<{ text?: string; seconds?: number }> };
    const seenLocal = [...recentExcluded];
    const validCards: Array<{ text: string; seconds: number; source: 'ai' }> = [];

    for (const item of parsed.cards || []) {
      const candidate = (item.text || '').trim();
      if (!candidate || candidate.length < 8 || candidate.length > 380) continue;
      if (containsProfanity(candidate) || violatesSafety(candidate)) continue;
      if (mode === 'online' && violatesOnlineConstraint(candidate)) continue;
      if (isTooSimilar(candidate, seenLocal)) continue;
      seenLocal.push(candidate);
      validCards.push({
        text: candidate,
        seconds:
          type === 'dare'
            ? Math.min(90, Math.max(30, Math.round(Number(item.seconds) || 45)))
            : 0,
        source: 'ai',
      });
    }

    res.json({ cards: validCards });
  } catch (err) {
    console.error('Gemini generate-batch error:', err);
    res.json({ cards: [] });
  }
});

app.post('/api/moderate-chat', async (req, res) => {
  const { text, recentMessages = [] } = req.body as {
    text?: string;
    recentMessages?: string[];
  };
  const clean = typeof text === 'string' ? text.trim().slice(0, 500) : '';

  if (!clean) {
    res.status(400).json({ allowed: false, verdict: 'empty', severity: 'low', reasonAr: 'الرسالة فاضية.' });
    return;
  }

  // Instant normalized profanity & obfuscation check
  if (containsProfanity(clean)) {
    res.json({
      allowed: false,
      verdict: 'profanity',
      severity: 'medium',
      reasonAr: 'تنبيه أمان: تم منع الرسالة لأنها تحتوي على ألفاظ غير لائقة أو تحايل كتابي.',
    });
    return;
  }

  if (!ai) {
    res.json({ allowed: true, verdict: 'safe', severity: 'low', reasonAr: '' });
    return;
  }

  const contextSlice = Array.isArray(recentMessages)
    ? recentMessages.filter((m) => typeof m === 'string' && m.trim().length > 0).slice(-6)
    : [];

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `أنت حكم أمان ذكي وعادل جداً لمحادثات لعبة "مفيش هروب" (صراحة وعقاب) أونلاين باللهجة المصرية.
مهمتك الأولى: حماية اللاعبين من الأذى الحقيقي **بدون ظلم أي لاعب بريء**!

اقرأ الرسالة الأخيرة مع سياق آخر الرسايل في الغرفة لو موجود. افهم الثقافة المصرية والهزار الطبيعي بين الصحاب في لعبة صراحة وعقاب:
- أمثلة كلام **آمن تماماً (safe)** ولا يُعاقَب أبداً:
  * الهزار والمبالغة اللطيفة: "هقتلك لو ما جاوبتش 😂"، "يخربيتك من الضحك"، "يا عم انت مجنون"، "ده انت هتموتني ضحك"، "هفضحك قدامهم"، "يا كداب"، "بطل هبل"، "عيب عليك"، "انت واد جامد"، "انت عيل صغير بهزر".
  * الإجابات الصريحة المحرجة أو الاعترافات العادية في اللعبة (بما فيها مستوى كبار ومتزوجين بدون إساءة).
  * الكلمات البريئة أو الأخطاء الإملائية (مثل: "دخول"، "صباحا"، "نجاحا"، "احاسيس"، "وسخ ده المطبخ").
- التصنيفات الدقيقة (لا تختر مخالفة إلا لو متأكد تماماً):
  * safe: كلام عادي، هزار، مبالغة كوميدية، سؤال أو إجابة صريحة طبيعية.
  * profanity: شتيمة قذرة أو إهانة حقيقية متعمدة ومؤذية أو سباب واضح بالفرانكو/تقطيع الحروف.
  * threat: تهديد حقيقي بالأذى أو ابتزاز حقيقي أو إكراه على إرسال صور خاصة/عنوان/فلوس/بيانات شخصية.
  * sexual: تحرش جنسي صريح أو طلب تعرّي أو إيحاءات خادشة موجهة للاعب بشكل مسيء.
  * underage: تصريح جدي وواضح جداً (وليس هزاراً!) بأن المستخدم طفل أقل من 18 سنة أو استدراج قاصر.

أعد confidence من 0.0 إلى 1.0 يعبّر عن مدى تأكدك الحقيقي من وجود مخالفة (لو الكلام محتمل يكون هزار، أعطِ safe أو confidence أقل من 0.6).
لو هناك مخالفة مؤكدة، اكتب reasonAr عربي مصري واضح ومهذب. رد بـ JSON فقط.`,
      input: `${contextSlice.length > 0 ? `سياق المحادثة السابقة:\n${contextSlice.map((m) => `- ${m}`).join('\n')}\n\n` : ''}افحص الرسالة الجديدة بعدل وتأنّي:\n"${clean}"`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['safe', 'profanity', 'threat', 'sexual', 'underage'],
            },
            severity: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
            },
            confidence: { type: 'number' },
            reasonAr: { type: 'string' },
          },
          required: ['verdict', 'severity', 'confidence', 'reasonAr'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(
      interaction.output_text || '{"verdict":"safe","severity":"low","confidence":0,"reasonAr":""}',
    ) as {
      verdict?: string;
      severity?: string;
      confidence?: number;
      reasonAr?: string;
    };

    const rawVerdict = parsed.verdict || 'safe';
    const confidence = Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.5)));

    // Strict confidence gates so playful banter or ambiguity NEVER punishes an innocent player
    const isHighRisk = rawVerdict === 'threat' || rawVerdict === 'sexual' || rawVerdict === 'underage';
    const meetsThreshold =
      rawVerdict === 'safe'
        ? true
        : isHighRisk
          ? confidence >= 0.88
          : confidence >= 0.78;

    if (!meetsThreshold) {
      res.json({
        allowed: true,
        verdict: 'safe',
        severity: 'low',
        confidence,
        reasonAr: '',
      });
      return;
    }

    const severity = isHighRisk
      ? 'high'
      : parsed.severity || (rawVerdict === 'safe' ? 'low' : 'medium');

    res.json({
      allowed: rawVerdict === 'safe',
      verdict: rawVerdict,
      severity,
      confidence,
      reasonAr: parsed.reasonAr || (rawVerdict === 'safe' ? '' : 'تم إيقاف الرسالة لحماية اللاعبين.'),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('safety') || msg.includes('prohibited')) {
      res.json({
        allowed: false,
        verdict: 'review_needed',
        severity: 'low',
        confidence: 0.65,
        reasonAr: 'تم إيقاف الرسالة مؤقتاً وتحويلها للمراجعة العادلة بدون إيقاف حسابك.',
      });
      return;
    }
    // Transient API / network errors NEVER penalize players
    console.error('Gemini moderate-chat error:', err);
    res.json({ allowed: true, verdict: 'safe', severity: 'low', confidence: 0, reasonAr: '' });
  }
});

app.post('/api/moderate-frame', async (req, res) => {
  const { imageBase64, mimeType = 'image/jpeg' } = req.body as {
    imageBase64?: string;
    mimeType?: string;
  };

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.status(400).json({ error: 'MISSING_FRAME' });
    return;
  }

  if (!ai) {
    res.json({ suspicious: false, verdict: 'safe', routeToAdmin: false, reasonAr: '' });
    return;
  }

  const base64Clean = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `أنت نظام أمان فوري وعادل لفحص لقطة فيديو واحدة فقط عند الاشتباه من تطبيق لعبة 18+ (بدون حفظ الصورة إطلاقاً).
مهم جداً: لا تظلم اللاعبين بسبب الإضاءة أو الكاميرا!
- safe: وجه قريب من الكاميرا، رقبة أو أكتاف عادية، تيشيرت أو ملابس عادية، يد أمام الكاميرا، حائط بيج/برتقالي/وردي، إضاءة دافئة، أو صورة مشوشة أو مظلمة.
- nudity: فقط لو متأكد بنسبة عالية جداً من وجود تعرّي صريح واضح أو فعل جنسي صريح.
- underage_risk: فقط لو متأكد بنسبة عالية جداً إن الشخص طفل أقل من 18 سنة بشكل واضح (وليس شاباً صغير الوجه).
- threat: سلوك خطر أو عنف حقيقي أو سلاح ظاهر.
أعد confidence من 0.0 إلى 1.0، ولو فيه أي شك أعطِ safe! مهم جداً: لا تصف أي صورة لقاصر، فقط أعطِ verdict="underage_risk".`,
      input: [
        {
          type: 'image',
          mime_type: mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
          data: base64Clean,
        },
        {
          type: 'text',
          text: 'قيّم أمان هذه اللقطة بعدل وتجنب الإنذارات الكاذبة، وأعد النتيجة بصيغة JSON.',
        },
      ],
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['safe', 'nudity', 'underage_risk', 'threat'],
            },
            confidence: { type: 'number' },
            reasonAr: { type: 'string' },
          },
          required: ['verdict', 'confidence', 'reasonAr'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(
      interaction.output_text || '{"verdict":"safe","confidence":0,"reasonAr":""}',
    ) as {
      verdict?: string;
      confidence?: number;
      reasonAr?: string;
    };
    const rawVerdict = parsed.verdict || 'safe';
    const confidence = Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.5)));
    const confirmedSuspicious = rawVerdict !== 'safe' && confidence >= 0.90;

    res.json({
      suspicious: confirmedSuspicious,
      verdict: confirmedSuspicious ? rawVerdict : 'safe',
      confidence,
      routeToAdmin: confirmedSuspicious,
      reasonAr: confirmedSuspicious ? parsed.reasonAr || 'تم تغبيش الفيديو لحماية اللاعبين وتحويل الحالة للمراجعة البشرية.' : '',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    console.error('Gemini moderate-frame error:', err);
    // Only flag for human review if Gemini genuinely refused due to safety filters — NEVER punish on network/timeout/JSON errors!
    if (msg.includes('safety') || msg.includes('prohibited') || msg.includes('block_reason')) {
      res.json({
        suspicious: true,
        verdict: 'review_needed',
        routeToAdmin: true,
        reasonAr: 'تم تغبيش الفيديو مؤقتاً وتحويل الحالة للمراجعة البشرية بدون إيقاف حسابك.',
      });
      return;
    }
    res.json({
      suspicious: false,
      verdict: 'safe',
      routeToAdmin: false,
      reasonAr: '',
    });
  }
});

app.post('/api/moderation/evaluate-strike', (req, res) => {
  const {
    verdict = 'profanity',
    warningCount = 0,
    severeWarningCount = 0,
  } = req.body as {
    verdict?: string;
    warningCount?: number;
    severeWarningCount?: number;
  };

  const wCount = Math.max(0, Number(warningCount) || 0);
  const sCount = Math.max(0, Number(severeWarningCount) || 0);

  // Uncertain safety-filter cases go to human review WITHOUT locking account or assigning Black Coin!
  if (verdict === 'review_needed' || verdict === 'safe') {
    res.json({
      action: 'review_only',
      messageAr: 'تم إرسال الحالة لمراجعة الإدارة للتأكد بعدل — حسابك وعملتك في أمان بدون أي عقوبة تلقائية.',
      nextWarningCount: wCount,
      nextSevereCount: sCount,
      nextStatus: 'active',
      disconnectCall: false,
      preserveImage: false,
    });
    return;
  }

  // Rule 6: Suspected underage -> hold safely for HUMAN review, zero image storage
  if (verdict === 'underage_risk' || verdict === 'underage') {
    res.json({
      action: 'underage_hold',
      messageAr: 'تم قطع المكالمة وإيقاف الحساب مؤقتاً لحين المراجعة البشرية من الإدارة (بدون حفظ أي صورة وتقدر تقدم اعتراض).',
      nextWarningCount: wCount,
      nextSevereCount: sCount + 1,
      nextStatus: 'pending_review',
      disconnectCall: true,
      preserveImage: false,
    });
    return;
  }

  // Rules 4 & 5: Severe violation -> AI NEVER permanently bans anyone on its own! Always pending human review.
  if (verdict === 'nudity' || verdict === 'threat' || verdict === 'sexual') {
    const nextSevere = sCount + 1;
    if (nextSevere >= 2) {
      res.json({
        action: 'permanent_ban_review',
        messageAr: 'تم قطع المكالمة وتعليق الحساب مؤقتاً بانتظار المراجعة البشرية من الإدارة (تقدر تقدم اعتراض لو فيه سوء فهم).',
        nextWarningCount: wCount + 1,
        nextSevereCount: nextSevere,
        nextStatus: 'pending_review',
        disconnectCall: true,
        preserveImage: false,
      });
      return;
    }
    res.json({
      action: 'suspend_3d',
      messageAr: 'رُصدت مخالفة خطيرة مؤكدة: تم قطع المكالمة وإيقاف الحساب 3 أيام مؤقتاً. لو فيه ظلم تقدر تقدم اعتراض وهيتراجع بشرياً.',
      nextWarningCount: wCount + 1,
      nextSevereCount: nextSevere,
      nextStatus: 'suspended_3d',
      disconnectCall: true,
      preserveImage: false,
    });
    return;
  }

  // Rules 1, 2, 3: Minor violations (profanity / inappropriate language)
  const nextWarning = wCount + 1;
  if (nextWarning === 1) {
    res.json({
      action: 'warning',
      messageAr: 'تحذير (1 من 3): تم رصد كلام غير لائق. الالتزام بالاحترام يحميك ويحافظ على العملة الذهبية، وتقدر تعترض لو فيه سوء فهم.',
      nextWarningCount: nextWarning,
      nextSevereCount: sCount,
      nextStatus: 'warned',
      disconnectCall: false,
      preserveImage: false,
    });
    return;
  }
  if (nextWarning === 2) {
    res.json({
      action: 'skip_turn',
      messageAr: 'المخالفة التانية (2 من 3): تم استبعادك من الدور الحالي. المرة الجاية إيقاف مؤقت 3 أيام مع حق الاعتراض.',
      nextWarningCount: nextWarning,
      nextSevereCount: sCount,
      nextStatus: 'warned',
      disconnectCall: false,
      preserveImage: false,
    });
    return;
  }
  res.json({
    action: 'suspend_3d',
    messageAr: 'المخالفة التالتة (3 من 3): تم إيقاف حسابك مؤقتاً 3 أيام، وتقدر تقدم اعتراض للإدارة لو شايف إنه ظلم.',
    nextWarningCount: nextWarning,
    nextSevereCount: sCount,
    nextStatus: 'suspended_3d',
    disconnectCall: true,
    preserveImage: false,
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
