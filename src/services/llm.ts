import { UserProfile, TrainingPlan, NutritionPlan } from '../types';

function extractJSON(text: string): any {
  // Supprimer les balises markdown ```json ... ```
  const stripped = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  // Trouver le premier { et le dernier } correspondant
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Aucun JSON trouvé dans la réponse');
  const jsonStr = stripped.slice(start, end + 1);
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    throw new Error('JSON invalide : ' + (e as Error).message);
  }
}

async function callDeepSeek(apiKey: string, prompt: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);

  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`API ${response.status}: ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content as string;
  } catch (e: any) {
    if (e.name === 'AbortError') throw new Error('Timeout — vérifie ta connexion internet');
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateTrainingPlan(profile: UserProfile, apiKey: string): Promise<TrainingPlan> {
  const goalLabel = {
    bulk: 'prise de masse (volume élevé, charges modérées, repos 60-90s)',
    cut: 'sèche (circuit/supersets, repos courts 30-60s, cardio)',
    maintain: 'maintien (équilibre force/volume, repos 75-90s)',
    strength: 'force pure (charges maximales, faible volume, repos longs 180-300s, méthode 5x5 ou 3x3)',
  }[profile.goal];

  const trainingDaysList = profile.trainingDays.map(d => ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'][d]).join(', ');

  const prompt = `Coach musculation expert. Génère UNE semaine d'entraînement (sera répétée 4 fois) pour ce profil :
- ${profile.weight}kg / ${profile.height}cm / ${profile.age}ans / métabolisme ${profile.metabolism}
- Objectif : ${goalLabel}
- Jours : ${trainingDaysList} (${profile.trainingDays.length} séances/semaine)
- Repos : FORCE=180-300s, MASSE=60-120s, SECHE=30-60s, MAINTIEN=75-90s

Réponds UNIQUEMENT en JSON minifié (pas d'espaces inutiles) :
{"weeks":[{"weekNumber":1,"days":[{"dayOfWeek":NUMBER,"workout":{"id":"w1d1","dayOfWeek":NUMBER,"weekNumber":1,"name":"NOM","durationMinutes":NUMBER,"exercises":[{"name":"NOM","sets":NUMBER,"reps":"8-10","restSeconds":NUMBER,"muscleGroup":"NOM","notes":"NOM"}]}}]}]}

Génère uniquement les jours d'entraînement (${profile.trainingDays.length} jours), pas les jours de repos. Max 5 exercices par séance.`;

  const text = await callDeepSeek(apiKey, prompt);
  const parsed = extractJSON(text);

  // Dupliquer la semaine 1 en 4 semaines
  const week1 = parsed.weeks[0];
  const weeks = [1, 2, 3, 4].map(n => ({
    ...week1,
    weekNumber: n,
    days: week1.days.map((d: any) => ({
      ...d,
      workout: d.workout ? { ...d.workout, weekNumber: n, id: `w${n}d${d.dayOfWeek}` } : undefined,
    })),
  }));

  return { weeks, generatedAt: new Date().toISOString() };
}

async function generateOneNutritionWeek(
  profile: UserProfile,
  apiKey: string,
  weekNumber: number,
  goal: string,
  targetCals: number,
  dailyBudget: string,
  previousThemes: string[]
): Promise<any[]> {
  const avoidStr = previousThemes.length > 0
    ? `Évite ces thèmes déjà utilisés : ${previousThemes.join(', ')}.`
    : '';

  const prompt = `Nutritionniste expert. Génère UNE semaine de repas (semaine ${weekNumber}/4) pour :
- ${profile.weight}kg / objectif ${goal} / ${targetCals} kcal/jour minimum
- Budget ${dailyBudget}€/jour / ${profile.cheatMealsPerWeek} cheat meal(s) le weekend / métabolisme ${profile.metabolism}
- Minimum ${Math.round(profile.weight * 2)}g protéines/jour
- 3 repas + 1 collation par jour. ${avoidStr}

JSON minifié, 7 jours (dayOfWeek 0=Lun à 6=Dim) :
{"days":[{"dayOfWeek":0,"meals":[{"name":"NOM","calories":600,"protein":40,"carbs":70,"fat":18,"ingredients":["150g poulet","200g riz"],"instructions":"1 phrase","estimatedCost":2.5,"isCheatMeal":false}]}]}

Max 2 ingrédients. Instructions 1 phrase. JSON minifié.`;

  const text = await callDeepSeek(apiKey, prompt);
  const parsed = extractJSON(text);
  return parsed.days ?? parsed.weeklyMeals ?? [];
}

export async function generateNutritionPlan(
  profile: UserProfile,
  apiKey: string,
  onWeekDone?: (weekIndex: number) => void
): Promise<NutritionPlan> {
  const dailyBudget = (profile.monthlyFoodBudget / 30).toFixed(2);
  const goal = profile.goal === 'bulk' ? 'prise de masse' : profile.goal === 'cut' ? 'sèche' : profile.goal === 'strength' ? 'force' : 'maintien';

  const bmr = Math.round(10 * profile.weight + 6.25 * profile.height - 5 * profile.age + 5);
  const tdee = Math.round(bmr * 1.55);
  const targetCals = goal === 'prise de masse' ? tdee + 400 : goal === 'sèche' ? tdee - 400 : goal === 'force' ? tdee + 200 : tdee;

  const themes = ['viandes rouges', 'poulet', 'poisson', 'végétarien'];
  const weeks: any[][] = [];

  for (let i = 0; i < 4; i++) {
    const week = await generateOneNutritionWeek(
      profile, apiKey, i + 1, goal, targetCals, dailyBudget,
      themes.slice(0, i)
    );
    weeks.push(week);
    onWeekDone?.(i);
  }

  return {
    weeklyMeals: weeks[0] ?? [],
    weeks,
    generatedAt: new Date().toISOString(),
  };
}
