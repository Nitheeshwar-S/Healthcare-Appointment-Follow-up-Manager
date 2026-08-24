class MockLLMProvider {
  isConfigured() {
    return true;
  }

  async generatePreVisitSummary(symptoms) {
    const main = symptoms.mainSymptoms || 'reported symptoms';
    const severity = (symptoms.severity || '').toLowerCase();
    
    let urgencyLevel = 'Low';
    if (severity.includes('severe') || severity.includes('high') || severity.includes('8') || severity.includes('9') || severity.includes('10')) {
      urgencyLevel = 'High';
    } else if (severity.includes('moderate') || severity.includes('medium') || severity.includes('5') || severity.includes('6') || severity.includes('7')) {
      urgencyLevel = 'Medium';
    }

    return {
      urgencyLevel,
      chiefComplaint: `Patient presents with ${main} (Duration: ${symptoms.duration || 'Not specified'}, Severity: ${symptoms.severity || 'Moderate'}).`,
      suggestedQuestions: [
        `How long have the main symptoms (${main}) been present and have they progressively worsened?`,
        `Are there any triggering factors, aggravating activities, or accompanying symptoms?`,
        `Has any over-the-counter or prescribed medication provided temporary relief?`
      ]
    };
  }

  async generatePostVisitSummary(consultation, prescription) {
    const diagnosisText = consultation.diagnosis ? ` Diagnosis: ${consultation.diagnosis}.` : '';
    const followUpText = consultation.followUpInstructions || 'Follow up with your healthcare provider as needed.';

    const medicationsList = Array.isArray(prescription) ? prescription.map(p => ({
      name: p.medicationName || 'Prescribed Medication',
      schedule: `${p.dosage || ''} - ${p.frequency || ''}`,
      instructions: p.instructions || `Take as directed for ${p.duration || 'specified duration'}`
    })) : [];

    return {
      summary: `Thank you for your visit. During today's consultation, your doctor evaluated your symptoms and notes.${diagnosisText} Please review your care plan below.`,
      medications: medicationsList,
      followUpSteps: [
        followUpText,
        'Reach out to your clinic if symptoms worsen or if you experience any side effects.',
        'Keep up with hydration and recommended rest.'
      ]
    };
  }
}

module.exports = MockLLMProvider;
