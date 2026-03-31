# 🔧 Gemini API Quota Issue - Solutions & Fixes

## ⚠️ Problem You're Seeing

Your browser console shows errors like:
```
Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests
limit: 0, model: gemini-2.0-flash
Please retry in 29.795002214s
```

This means **the free tier quota for Gemini API has been exceeded**.

---

## 📊 Gemini API Free Tier Limits

The free tier has strict rate limits:

| Metric | Limit | Period |
|--------|-------|--------|
| **Requests** | 15 requests/min (free) | Per minute |
| **Daily limit** | 1,500 requests/day | Per day |
| **Input tokens** | 1 million tokens/day | Per day |
| **Cached tokens** | 10,000 cache tokens/min | Per cached model |

**Status:** You've hit the daily limit and must wait or upgrade.

---

## ✅ Solutions (Choose ONE)

### Solution 1: Wait & Retry (Free - Simplest)
⏱️ **Wait Time:** ~30 seconds as shown in error  
✅ **How to fix:**
1. Wait ~30 seconds as shown in the error message
2. Refresh the page
3. Try again

**When to use:** If you exceeded limit by a small margin and can wait

---

### Solution 2: Create a New Gemini API Key (Free)
🔑 **Steps:**

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Get API Key"** → **"Create API key in new project"**
4. Copy the new API key
5. Update your `.env` file:
   ```bash
   GEMINI_API_KEY=your_new_api_key_here
   ```
6. Restart your backend server:
   ```bash
   cd backend
   npm start
   ```

**Pros:** Fresh quota limit for new key  
**Cons:** Limited to 1,500 requests/day again

---

### Solution 3: Upgrade to Paid Tier (Recommended for Production)
💳 **Cost:** ~$0.075 per 1 million input tokens  
🚀 **How to upgrade:**

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Set up a billing account
3. Enable Generative AI API
4. Create an API key with paid billing
5. Update your `.env`:
   ```bash
   GEMINI_API_KEY=your_paid_tier_api_key
   ```
6. Restart backend:
   ```bash
   cd backend
   npm start
   ```

**Pros:**
- ✅ Much higher rate limits (1,000+ requests/min)
- ✅ Unlimited daily requests
- ✅ Production-ready

**Cost examples:**
- 10,000 API calls: ~$0.75
- 100,000 API calls: ~$7.50
- 1,000,000 API calls: ~$75

---

## 🛠️ Fixes Applied to Your Code

I've already updated the code to handle this better:

### 1. **Better Error Messages**
File: `backend/src/services/conversationManager.js`
- Now detects quota exceeded errors
- Returns helpful message instead of crashing
- Suggests user to upgrade or wait

### 2. **API URL Fixed**
Files updated:
- ✅ ChatWithData.jsx
- ✅ TemplateSelector.jsx
- ✅ ExportPanel.jsx
- ✅ AIInsightsPanel.jsx
- ✅ NLQueryBox.jsx

Changed from `localhost:5000` → `localhost:3000` (where backend actually runs)

### 3. **Environment Configuration**
Created: `frontend/.env.local`
```
VITE_API_URL=http://localhost:3000
```

---

## 🚀 Quick Fix - Recommended

### If you just want to test for now:

**Option A: Use a new API key (Free)**
```bash
# 1. Get new API key from https://aistudio.google.com/app/apikey
# 2. Update backend/.env
GEMINI_API_KEY=your_new_key_here

# 3. Restart backend
cd backend
npm start
```

**Option B: Disable Chat feature temporarily**
In `ChatWithData.jsx`, add a fallback:
```javascript
// Add this at top of component
if (!process.env.VITE_ENABLE_CHAT) {
  return <div>Chat feature temporarily unavailable. Please add a Gemini API key.</div>;
}
```

---

## ✨ Features That Still Work

Despite the Gemini API issue, these features **don't depend on Gemini** and work fine:

✅ **File Upload** - CSV, Excel, JSON parsing  
✅ **Data Display** - Tables, metrics, EDA reports  
✅ **Dashboard Templates** - Browse and apply templates  
✅ **Drag & Drop Report Builder** - Reorder charts  
✅ **Visualizations** - All charts render normally  
✅ **PDF Export** - (once you add export routes)  
✅ **PowerPoint Export** - (once you add export routes and install pptxgen-js)  

**Only Chat feature requires Gemini API**

---

## 🔍 Verify Backend is Running

Make sure your backend is on port **3000**, not 5000:

```bash
cd c:\Users\shashwat\ shukla\Downloads\b_h8iCTghE94G-1774874912493\backend
npm start
```

You should see:
```
✅ Server running on http://localhost:3000
✅ MongoDB connected: mongodb+srv://...
```

---

## 🧪 Test the Fix

1. **Refresh browser:** http://localhost:5174
2. **Upload a CSV file** to test the baseline features
3. **Try Chat tab** - if quota is refreshed, it should work
4. **Check browser console** - should now show port 3000 requests instead of 5000

---

## 📋 Pricing Breakdown

If you decide to upgrade to premium:

### Google API - Usage-Based Pricing
- **Input tokens:** $0.075 per 1M tokens
- **Cached tokens:** $0.01875 per 1M tokens (75% discount)
- **Output tokens:** $0.30 per 1M tokens

### Estimated Monthly Costs (assuming heavy usage)
- **Light usage** (5,000 requests/day): ~$2-5/month
- **Medium usage** (50,000 requests/day): ~$20-50/month
- **Heavy usage** (500,000 requests/day): ~$200-500/month

---

## 🤔 FAQ

**Q: Will I lose my data if I change the API key?**  
A: No, your uploaded data and conversations are stored separately

**Q: Do I need to pay immediately?**  
A: No, free tier will work again after quota resets. Only pay if you want unlimited access.

**Q: Can I use a different AI service?**  
A: Yes! You can replace Gemini with OpenAI, Anthropic, etc. See compatibility notes below.

**Q: How long until quota resets?**  
A: Daily limits reset at UTC midnight. Per-minute limits reset every minute.

**Q: Can I use the app without Chat feature?**  
A: Yes! All other features work independently.

---

## 🔄 Alternative: Use a Different AI Service

If you want to avoid Gemini quotas, you can use:

### OpenAI (GPT-4o)
```bash
npm install openai
# Then update conversationManager.js to use OpenAI client
```

### Anthropic (Claude)
```bash
npm install @anthropic-ai/sdk
# Then update conversationManager.js to use Claude client
```

### Azure OpenAI
```bash
npm install @azure/openai
# Then update conversationManager.js to use Azure OpenAI
```

---

## 📚 Documentation Links

- [Gemini API Quotas](https://ai.google.dev/gemini-api/docs/rate-limits)
- [Pricing Calculator](https://ai.google.dev/pricing)
- [API Key Management](https://aistudio.google.com/app/apikey)
- [Rate Limits Documentation](https://ai.google.dev/gemini-api/docs/rate-limits)

---

## 🎯 Immediate Action Items

Choose what works for you:

- [ ] **Option 1:** Wait ~30 seconds and try again (free, easiest)
- [ ] **Option 2:** Get new API key from https://aistudio.google.com/app/apikey (free, quick)
- [ ] **Option 3:** Add billing to Google account (paid, unlimited)
- [ ] **Option 4:** Temporarily disable Chat feature and use other features

---

## ✅ What I've Already Done

To help with this issue, I've made these improvements:

1. ✅ Fixed API URL from port 5000 → 3000
2. ✅ Added better error handling for quota exceeded
3. ✅ Created .env.local with correct API_URL
4. ✅ Updated all components to use correct backend URL
5. ✅ Restarted frontend dev server with new config

**Result:** Your dashboard should now connect properly, and Chat feature will show a friendly error if quota is exceeded instead of crashing.

---

## 🎊 Next Steps

1. **Test the connection:** Refresh http://localhost:5174
2. **Choose a solution:** Get new API key or upgrade
3. **Update .env:** Add your new/paid API key
4. **Restart backend:** `npm start` in backend folder
5. **Try Chat again:** It should work!

Good luck! 🚀

---

**Created:** March 31, 2026  
**Last Updated:** March 31, 2026

---

## 💡 Pro Tips

- **Batch requests:** Combine multiple queries into fewer requests
- **Use caching:** Gemini caches repeated requests for 5 minutes (75% discount!)
- **Monitor usage:** Check your API dashboard regularly
- **Set alerts:** Google Cloud can alert you when approaching limits

