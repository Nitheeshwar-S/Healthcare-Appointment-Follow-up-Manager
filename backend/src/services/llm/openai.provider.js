const OpenAI = require('openai');
const env = require('../../config/env');

class OpenAIProvider {
  constructor() {
    this.client = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;
    this.model = env.OPENAI_MODEL || 'gpt-4o-mini';
  }

  isConfigured() {
    return Boolean(this.client && env.OPENAI_API_KEY);
  }

  async generatePreVisitSummary(symptoms) {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key is not configured.');
    }

    const systemPrompt = `You are a medical administrative assistant AI. Your task is to analyze patient-submitted symptoms to help the doctor prepare for the appointment.

CRITICAL SAFETY & COMPLIANCE RULES:
1. Do NOT make medical diagnoses.
2. Do NOT suggest medical treatments or prescriptions.
3. Base urgency level strictly on the patient's reported symptoms.
4. Output MUST be valid, parseable JSON with NO markdown formatting or surrounding backticks.

Expected JSON schema:
{
  "urgencyLevel": "Low" | "Medium" | "High",
  "chiefComplaint": "Concise 1-2 sentence summary of primary symptoms",
  "suggestedQuestions": [
    "Question 1 for doctor to ask",
    "Question 2 for doctor to ask",
    "Question 3 for doctor to ask"
  ]
}`;

    const userPrompt = `Patient Reported Symptoms:
Main Symptoms: ${symptoms.mainSymptoms || 'Not provided'}
Duration: ${symptoms.duration || 'Not specified'}
Severity: ${symptoms.severity || 'Not specified'}
Additional Symptoms: ${symptoms.additionalSymptoms || 'None'}
Notes: ${symptoms.notes || 'None'}`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content;
    return JSON.parse(content);
  }

  async generatePostVisitSummary(consultation, prescription) {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key is not configured.');
    }

    const systemPrompt = `You are a medical communication assistant AI. Your task is to translate doctor clinical notes into a clear, patient-friendly post-visit summary.

CRITICAL SAFETY RULES:
1. Do NOT invent new medications or alter prescribed dosages/frequencies.
2. Medication details MUST strictly match the doctor's prescription list.
3. Follow-up steps MUST come directly from the doctor's notes/instructions.
4. Language must be compassionate, clear, and easy for a patient to understand.
5. Output MUST be valid, parseable JSON with NO markdown formatting or surrounding backticks.

Expected JSON schema:
{
  "summary": "Clear, patient-friendly summary of the visit and findings",
  "medications": [
    {
      "name": "Medication Name",
      "schedule": "Dosage and Frequency",
      "instructions": "Specific intake instructions"
    }
  ],
  "followUpSteps": [
    "Step 1",
    "Step 2"
  ]
}`;

    const userPrompt = `Clinical Notes: ${consultation.clinicalNotes || 'None'}
Diagnosis: ${consultation.diagnosis || 'None'}
Follow-up Instructions: ${consultation.followUpInstructions || 'None'}
Prescriptions: ${JSON.stringify(prescription || [])}`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content;
    return JSON.parse(content);
  }
}

module.exports = OpenAIProvider;
