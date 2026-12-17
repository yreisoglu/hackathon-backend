const OpenAI = require("openai");

const apiKey = process.env.OPENAI_API_KEY;

const openai = new OpenAI({
  apiKey,
});

const chatCompletion = async (messages) => {
  return openai.chat.completions.create({
    messages,
    model: "gpt-4-turbo",
    response_format: { type: "json_object" },
  });
};

const createImage = async (prompt) => {
  return openai.images.generate({
    model: "dall-e-3",
    prompt,
  });
};

module.exports = { chatCompletion, createImage };
