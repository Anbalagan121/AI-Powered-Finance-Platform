
import { NextResponse } from "next/server";

const API_URL = "https://api.exchangerate-api.com/v4/latest";

/**
 * Server Action to fetch exchange rates.
 * @param {string} baseCurrency (e.g. "USD", "INR", "EUR")
 * @returns {Promise<object>} { success: boolean, rates: object, date: string }
 */
export async function getExchangeRates(baseCurrency = "INR") {
    try {
        const response = await fetch(`${API_URL}/${baseCurrency}`, {
            next: { revalidate: 3600 } // Cache for 1 hour
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch rates: ${response.statusText}`);
        }

        const data = await response.json();
        return {
            success: true,
            rates: data.rates,
            date: data.date
        };
    } catch (error) {
        console.error("Exchange Rate Error:", error);
        return { success: false, error: error.message };
    }
}
