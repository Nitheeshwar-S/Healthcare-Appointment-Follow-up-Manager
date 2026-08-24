const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');
const llmService = require('../src/services/llm/llm.service');

describe('LLM Service & Graceful Degradation', () => {
  test('generatePreVisitSummary - Returns structured output with urgencyLevel, chiefComplaint, suggestedQuestions', async () => {
    const symptoms = {
      mainSymptoms: 'Severe persistent migraine and sensitivity to light',
      duration: '4 days',
      severity: 'Severe (8/10)',
      additionalSymptoms: 'Nausea',
    };

    const summary = await llmService.generatePreVisitSummary(symptoms);
    expect(summary.urgencyLevel).toBeDefined();
    expect(['Low', 'Medium', 'High']).toContain(summary.urgencyLevel);
    expect(summary.chiefComplaint).toBeDefined();
    expect(Array.isArray(summary.suggestedQuestions)).toBe(true);
    expect(summary.suggestedQuestions.length).toBeGreaterThanOrEqual(3);
  });

  test('generatePostVisitSummary - Returns patient-friendly summary matching prescription', async () => {
    const consultation = {
      clinicalNotes: 'Patient evaluated for acute migraine. Prescribed oral sumatriptan.',
      diagnosis: 'Acute Migraine without aura',
      followUpInstructions: 'Return in 10 days if symptoms persist.',
    };

    const prescriptions = [
      {
        medicationName: 'Sumatriptan',
        dosage: '50mg',
        frequency: 'As needed',
        duration: '5 days',
        instructions: 'Take 1 tablet at onset of headache',
      },
    ];

    const summary = await llmService.generatePostVisitSummary(consultation, prescriptions);
    expect(summary.summary).toBeDefined();
    expect(Array.isArray(summary.medications)).toBe(true);
    expect(Array.isArray(summary.followUpSteps)).toBe(true);
  });
});
