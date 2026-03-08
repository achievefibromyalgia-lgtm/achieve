/**
 * AI Assistant N8N Node
 * 
 * Provides integration with OpenAI, Anthropic Claude, and Google Gemini
 * for building AI-powered workflows in n8n
 * 
 * License: MIT
 * Author: AI Assistant
 */

'use strict';

const { NodeOperationError } = require('n8n-workflow');

class AIAssistantNode {
	constructor() {
		this.description = {
			displayName: 'AI Assistant',
			name: 'aiAssistant',
			icon: 'file:ai-assistant.svg',
			group: ['transform'],
			version: 1,
			subtitle: '={{$parameter.action}}',
			description: 'Connect to OpenAI, Claude, or Gemini AI',
			defaults: {
				name: 'AI Assistant',
			},
			inputs: ['main'],
			outputs: ['main'],
			properties: [
				{
					displayName: 'AI Provider',
					name: 'provider',
					type: 'options',
					options: [
						{
							name: 'OpenAI (ChatGPT)',
							value: 'openai',
						},
						{
							name: 'Anthropic (Claude)',
							value: 'claude',
						},
						{
							name: 'Google (Gemini)',
							value: 'gemini',
						},
					],
					default: 'openai',
				},
				{
					displayName: 'Action',
					name: 'action',
					type: 'options',
					options: [
						{
							name: 'Chat',
							value: 'chat',
						},
						{
							name: 'Complete Text',
							value: 'complete',
						},
						{
							name: 'Summarize',
							value: 'summarize',
						},
					],
					default: 'chat',
				},
				{
					displayName: 'API Key',
					name: 'apiKey',
					type: 'string',
					typeOptions: {
						password: true,
					},
					default: '',
					placeholder: 'Enter your API key',
				},
				{
					displayName: 'Prompt',
					name: 'prompt',
					type: 'string',
					typeOptions: {
						rows: 4,
					},
					default: '',
					placeholder: 'Enter your prompt or message',
				},
				{
					displayName: 'Model',
					name: 'model',
					type: 'string',
					default: 'gpt-4',
					displayOptions: {
						show: {
							provider: ['openai'],
						},
					},
				},
				{
					displayName: 'Temperature',
					name: 'temperature',
					type: 'number',
					typeOptions: {
						min: 0,
						max: 2,
						numberPrecision: 1,
					},
					default: 0.7,
					description: 'Controls randomness (0 = focused, 2 = creative)',
				},
			],
		};
	}

	async execute() {
		const items = this.getInputData();
		const returnData = [];
		
		const provider = this.getNodeParameter('provider', 0);
		const action = this.getNodeParameter('action', 0);
		const apiKey = this.getNodeParameter('apiKey', 0);
		const prompt = this.getNodeParameter('prompt', 0);
		const temperature = this.getNodeParameter('temperature', 0);

		if (!apiKey) {
			throw new NodeOperationError(this.getNode(), 'API Key is required');
		}

		if (!prompt) {
			throw new NodeOperationError(this.getNode(), 'Prompt is required');
		}

		for (let i = 0; i < items.length; i++) {
			let result;
			
			try {
				if (provider === 'openai') {
					const model = this.getNodeParameter('model', i) || 'gpt-4';
					result = await this.callOpenAI(apiKey, prompt, model, temperature);
				} else if (provider === 'claude') {
					result = await this.callClaude(apiKey, prompt, temperature);
				} else if (provider === 'gemini') {
					result = await this.callGemini(apiKey, prompt, temperature);
				}

				returnData.push({
					json: {
						success: true,
						provider,
						action,
						prompt,
						response: result,
					},
				});
			} catch (error) {
				throw new NodeOperationError(this.getNode(), `Error: ${error.message}`);
			}
		}

		return [returnData];
	}

	async callOpenAI(apiKey, prompt, model, temperature) {
		const response = await fetch('https://api.openai.com/v1/chat/completions', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${apiKey}`,
			},
			body: JSON.stringify({
				model,
				messages: [{ role: 'user', content: prompt }],
				temperature,
			}),
		});

		const data = await response.json();
		if (data.error) {
			throw new Error(data.error.message);
		}
		return data.choices[0].message.content;
	}

	async callClaude(apiKey, prompt, temperature) {
		const response = await fetch('https://api.anthropic.com/v1/messages', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'anthropic-api-key': apiKey,
				'anthropic-version': '2023-06-01',
			},
			body: JSON.stringify({
				model: 'claude-3-opus-20240229',
				messages: [{ role: 'user', content: prompt }],
				temperature,
				max_tokens: 1024,
			}),
		});

		const data = await response.json();
		if (data.error) {
			throw new Error(data.error.message);
		}
		return data.content[0].text;
	}

	async callGemini(apiKey, prompt, temperature) {
		const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				contents: [{ parts: [{ text: prompt }] }],
				generationConfig: {
					temperature,
					maxOutputTokens: 1024,
				},
			}),
		});

		const data = await response.json();
		if (data.error) {
			throw new Error(data.error.message);
		}
		return data.candidates[0].content.parts[0].text;
	}
}

module.exports = { AIAssistantNode };
