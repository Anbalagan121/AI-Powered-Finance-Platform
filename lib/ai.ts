import { GoogleGenerativeAI } from "@google/generative-ai";

export const categorizeTransaction = async (description: string): Promise<string> => {
    if (!process.env.GEMINI_API_KEY) {
        console.warn("GEMINI_API_KEY not found. Returning 'Uncategorized'.");
        return "Uncategorized";
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-8b" });

    try {
        const prompt = `Categorize this transaction: "${description}". return only the category name (e.g., Food, Travel, Rent, Bills, Shopping, Salary, Investment, Misc). Return "Uncategorized" if unsure.`;
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text().trim() || "Uncategorized";
    } catch (error) {
        console.error("AI Categorization failed:", error);
        return "Uncategorized";
    }
};

export const generateMonthlyReport = async (stats: Record<string, any>, prompt: string): Promise<{ summary: string, insights: string[], advice: string }> => {
    if (!process.env.GEMINI_API_KEY) {
        return {
            summary: "AI Key Missing - Mock Report",
            insights: ["You spent money.", "You earned money."],
            advice: "Add GEMINI_API_KEY for real insights."
        };
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-8b" });

    try {
        const fullPrompt = `
        You are a helpful financial assistant. 
        Analyze this data: ${JSON.stringify(stats)}. 
        ${prompt}
        
        IMPORTANT: Output strictly valid JSON (no markdown code blocks) with fields: 
        'summary' (string), 
        'insights' (array of strings), 
        and 'advice' (string).`;

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        let text = response.text();

        // Cleanup markdown
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        console.log("AI Response:", text); // Debugging

        return JSON.parse(text);
    } catch (error) {
        console.error("AI Report Generation failed:", error);
        return {
            summary: "We couldn't generate insights right now.",
            insights: ["Try adding more transaction data.", "Check your internet connection."],
            advice: "Ensure your API key is valid and you have transactions."
        };
    }
};

export const scanReceipt = async (file: File): Promise<{ amount?: number; date?: string; description?: string; category?: string }> => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY missing");
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Use gemini-1.5-flash as requested. 
    // Ensure the API key has access to this model in Google AI Studio.
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-8b" });

    try {
        const arrayBuffer = await file.arrayBuffer();
        const base64Data = Buffer.from(arrayBuffer).toString("base64");

        const prompt = `
            Analyze this receipt image. Extract the following details into STRICT JSON format:
            - amount: (number) The total amount paid. JUST THE NUMBER. No currency symbols.
            - date: (string) The date of the transaction in ISO format (YYYY-MM-DD).
            - description: (string) A short description of the purchase (e.g., store name).
            - category: (string) A suggested category (e.g., Food, Travel, Bills, Shopping).
            
            If a field is not found, omit it or use null. Do NOT return markdown code blocks. 
            Just return the raw JSON string.
        `;

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: base64Data,
                    mimeType: file.type || "image/jpeg",
                },
            },
        ]);

        const response = await result.response;
        const text = response.text().replace(/```json/g, "").replace(/```/g, "").trim();

        try {
            const data = JSON.parse(text);

            // LOG FOR DEMO: Verify Scan Data
            console.log("[RECEIPT SCANNED] Extracted Data:", data);

            return {
                amount: data.amount ? parseFloat(data.amount) : undefined,
                date: data.date,
                description: data.description,
                category: data.category
            };
        } catch (jsonError) {
            console.error("Failed to parse AI response as JSON:", text);
            throw new Error("Invalid AI response format");
        }

    } catch (error) {
        console.error("Receipt scanning failed:", error);
        throw new Error("Failed to scan receipt");
    }
};
