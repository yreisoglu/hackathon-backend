require("dotenv").config();
require("./db")();
const express = require("express");
const cors = require("cors");
const { chatCompletion, createImage } = require("./gpt");
const AdModel = require("./models/Ad");

const app = express();
const port = 3001;
app.use(express.json());
app.use(cors());

let totalBudget;
let currency;
let ads = [];
const messages = [];

app.listen(port, async () => {
  if (ads.length === 0) {
    ads = await AdModel.find({});
  }
  totalBudget = ads.reduce((tot, cur) => (tot += cur.budget), 0);
  currency = ads[0].currency;

  messages.push({
    role: "system",
    content: `
      You are a prediction assistant. In the following message, you will get JSON object containing array of objects about company's ads. 
      Your task is to examine all objects and predict the following keys for the described ad: 
      budget, platforms, targetAudienceAge, targetAudienceIncome, targetAudienceInterests, days as JSON object. 
      Your predictions should maximize the ad profit.
      Always remember that we use no platforms other these platforms: Facebook, Instagram, Twitter.
    `,
  });
  messages.push({ role: "user", content: JSON.stringify(ads) });

  console.log(`Server is running on port ${port}`);
});

app.get("/", async (req, res) => {
  return res.send("Welcome to the machine");
});

app.get("/ads", async (req, res) => {
  return res.send(ads);
});

app.get("/tags", async (req, res) => {
  const uniqueTags = new Set(ads.map((ad) => ad.tags).flat(1));
  return res.send([...uniqueTags]);
});

app.post("/tag-output", async (req, res) => {
  const { tag } = req.body;
  const adsWithTags = ads.filter((ad) => ad.tags.includes(tag));

  const totalImpressions = adsWithTags.reduce(
    (tot, cur) => (tot += cur.impressions),
    0
  );
  const totalConversion = adsWithTags.reduce(
    (tot, cur) => (tot += (cur.impressions / 100) * cur.conversionRate),
    0
  );
  const totalCTR = adsWithTags.reduce(
    (tot, cur) => (tot += (cur.impressions / 100) * cur.ctr),
    0
  );
  const totalEngagement = adsWithTags.reduce(
    (tot, cur) => (tot += (cur.impressions / 100) * cur.engagementRate),
    0
  );
  const budget = adsWithTags.reduce((tot, cur) => (tot += cur.budget), 0);

  return res.json({
    totalBudget,
    currency,
    budget,
    conversionRate: parseInt((totalConversion / totalImpressions) * 100),
    ctr: parseInt((totalCTR / totalImpressions) * 100),
    engagementRate: parseInt((totalEngagement / totalImpressions) * 100),
  });
});

app.post("/suggest", async (req, res) => {
  const { description, tag = "" } = req.body;

  const prompt = `For the following description: ${description}, 
    include budget, platforms, targetAudienceAge, targetAudienceIncome, targetAudienceInterests, days keys in JSON object.
    For each key, the value will be an object of two keys: value and comment. Include your suggestions in value key, and
    include 2-3 sentences explanation of why you suggested that (re-write suggestions in comment). 
    Suggest 4 days at maximum, don't suggest all 7 days of the week. 
    For each string element in targetAudienceInterests array, use translated version of them in the language you receive description, and make first letter capital.
    Analyze the big array of objects with "tag": "${tag}" in it in the first message and keep your suggestions around it and comments referencing to it.
    Response as in this interface format:
    budget: {
      value: number;
      comment: string;
    };
    targetAudienceAge: {
      value: number[];
      comment: string;
    };
    targetAudienceIncome: {
      value: number[];
      comment: string;
    };
    targetAudienceInterests: {
      value: string[];
      comment: string;
    };
    days: {
      value: number[];
      comment: string;
    };`;

  messages.push({ role: "user", content: prompt });
  const resp = await chatCompletion(messages);

  if (resp.choices.length) {
    return res.json(JSON.parse(resp.choices[0].message.content));
  }
  return res.status(400).json({ message: "AI error" });
});

app.post("/generate-ad", async (req, res) => {
  const {
    isSingleAd,
    budget,
    currency = "USD",
    platforms,
    description,
    tag,
    year,
    months, // [4, 6]
    days,
    age, // [20, 30]
  } = req.body || {};

  const adTitlePostPrompt = `
    For the following described social media ad description: "${description}",
    for the following platforms: "${JSON.stringify(platforms)}",
    for the following budget: "${budget} ${currency}",
    for the following months: "${JSON.stringify(months)}" and year: "${year}", 
    for the following days: "${JSON.stringify(days)}",
    for the following days: "${JSON.stringify(age)}",
    generate different title and post for each of these platforms: 
    ${JSON.stringify(platforms)} (return response in the same order as these).

    Analyze the big array of objects with "tag": "${tag}" in it in the above message and keep your title and post suggestions around it.
    Response as JSON with title, post, expectedCtr, expectedConversionRate, expectedEngagementRate keys inside another key named with platform. 
    expectedCtr, expectedConversionRate, expectedEngagementRate are your expectations based on previous results and expected success of this ad.
    For example, send response as in this interface format: 
    {
      Facebook: {
        title: string;
        post: string;
        expectedCtr: integer;
        expectedConversionRate: integer;
        expectedEngagementRate: integer;
      },
      Instagram: {
        title: string;
        post: string;
        expectedCtr: integer;
        expectedConversionRate: integer;
        expectedEngagementRate: integer;
      },
      Twitter: {
        title: string;
        post: string;
        expectedCtr: integer;
        expectedConversionRate: integer;
        expectedEngagementRate: integer;
      }
    }
    For example, if there are two elements in platforms, this object should have two keys as well.`;

  messages.push({ role: "user", content: adTitlePostPrompt });
  console.log(adTitlePostPrompt);
  const resp = await chatCompletion(messages);

  if (!resp.choices.length)
    return res.status(400).json({ message: "AI error" });

  const respObject = JSON.parse(resp.choices[0].message.content);
  const adsWithTag = ads.filter((ad) => ad.tags.includes(tag));

  if (isSingleAd) {
    const imagePrompt = `
      ${JSON.stringify(adsWithTag)}

      Look at above ad data and analyze the image keywords and success of the ad. Then, 
      for the following described social media ad description: "${description}",
      for the following budget: "${budget} ${currency}",
      for the following tag: "${tag}",
      no text in the image,
      create an image suitable for a social media post`;
    const imageResponse = await createImage(imagePrompt);
    console.log(imageResponse);
    console.log(respObject);

    return res.json(
      platforms.reduce((acc, cur) => {
        acc[cur] = {
          ...respObject[platforms[0]],
          image: imageResponse.data[0].url,
        };
        return acc;
      }, {})
    );
  } else {
    const imagePrompt = `
      ${JSON.stringify(adsWithTag)}

      Look at above ad data and analyze the image keywords and success of the ad. Then, 
      for the following described social media ad description: "${description}",
      for the following platforms: "${JSON.stringify(platforms)}",
      for the following budget: "${budget} ${currency}",
      for the following tag: "${tag}",
      no text in the image,
      create an image suitable for sharing on`;

    const imgs = await Promise.all(
      platforms.map((platform) => {
        const imagePromptPlatform = `${imagePrompt} ${platform}.`;
        return createImage(imagePromptPlatform);
      })
    );
    console.log(respObject);
    console.log(imgs);

    return res.json(
      imgs.reduce((acc, cur, index) => {
        acc[platforms[index]] = {
          ...respObject[platforms[index]],
          image: cur.data[0].url,
        };
        return acc;
      }, {})
    );
  }
});

app.post("/regenerate-part", async (req, res) => {
  const { ad, part, platform, tag } = req.body || {};
  const parts = ["title", "post", "image"];
  if (!parts.includes(part))
    return res.status(400).json({ message: "Invalid body" });

  if (part === "image") {
    const adsWithTag = ads.filter((ad) => ad.tags.includes(tag));

    const newPrompt = `
      ${JSON.stringify(adsWithTag)}

      Look at above ad data and analyze the image keywords and success of the ad. Then, 
      create social media ad image for ${platform}, for the below ad (no text in the image):

      ${JSON.stringify(ad)}`;

    const resp = await createImage(newPrompt);
    console.log(resp);
    return res.send({ image: resp.data[0].url });
  } else {
    const refreshPrompt = `
      For this above ad, for the platform ${platform}, regenerate the following part: ${part}.
      Response as JSON object with value key in it. Response as in this interface format:
      {
        value: string;
      }`;

    messages.push({ role: "user", content: refreshPrompt });
    const resp = await chatCompletion(messages);

    if (resp.choices.length) {
      return res.json(JSON.parse(resp.choices[0].message.content));
    }
  }

  return res.status(400).json({ message: "AI error" });
});

app.post("/save-ad", async (req, res) => {
  const { ad } = req.body;
  const newAd = new AdModel(ad);
  const response = await newAd.save();
  return res.json(response);
});
