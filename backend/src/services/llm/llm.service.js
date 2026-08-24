const OpenAIProvider = require('./openai.provider');
const MockLLMProvider = require('./mock.provider');

class LLMService {
  constructor() {
    this.openaiProvider = new OpenAIProvider();
    this.mockProvider = new MockLLMProvider();
  }

  getProvider() {
    if (this.openaiProvider.isConfigured()) {
      return this.openaiProvider;
    }
    return this.mockProvider;
  }

  async generatePreVisitSummary(symptoms) {
    const provider = this.getProvider();
    try {
      return await provider.generatePreVisitSummary(symptoms);
    } catch (error) {
      console.warn(`[LLMService] Primary provider failed: ${error.message}. Falling back to mock provider.`);
      return await this.mockProvider.generatePreVisitSummary(symptoms);
    }
  }

  async generatePostVisitSummary(consultation, prescription) {
    const provider = this.getProvider();
    try {
      return await provider.generatePostVisitSummary(consultation, prescription);
    } catch (error) {
      console.warn(`[LLMService] Primary provider failed: ${error.message}. Falling back to mock provider.`);
      return await this.mockProvider.generatePostVisitSummary(consultation, prescription);
    }
  }
}

module.exports = new LLMService();
