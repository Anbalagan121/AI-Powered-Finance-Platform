import * as React from "react";
import {
  Html,
  Body,
  Container,
  Heading,
  Text,
  Preview,
} from "@react-email/components";

export default function EmailTemplate({
  userName = "User",
  type = "budget-alert",
  data = {},
}) {
  // MONTHLY REPORT TEMPLATE
  if (type === "monthly-report") {
    return (
      <Html>
        <Preview>Monthly Report for {userName}</Preview>

        <Body style={styles.body}>
          <Container style={styles.container}>
            <Heading style={styles.title}>
              Monthly Finance Report
            </Heading>

            <Text style={styles.text}>
              Hello {userName},
            </Text>

            <Text style={styles.text}>
              Here is your monthly summary:
            </Text>

            <Text style={styles.text}>
              Total Spending: ₹{data.totalSpending || 0}
            </Text>

            <Text style={styles.text}>
              Total Savings: ₹{data.totalSavings || 0}
            </Text>
          </Container>
        </Body>
      </Html>
    );
  }

  // BUDGET ALERT TEMPLATE
  if (type === "budget-alert") {
    return (
      <Html>
        <Preview>Budget Alert for {userName}</Preview>

        <Body style={styles.body}>
          <Container style={styles.container}>
            <Heading style={styles.title}>
              ⚠️ Budget Alert
            </Heading>

            <Text style={styles.text}>
              Hello {userName},
            </Text>

            <Text style={styles.alert}>
              You have exceeded 80% of your monthly budget.
            </Text>

            <Text style={styles.text}>
              Budget Limit: ₹{data.budget || 0}
            </Text>

            <Text style={styles.text}>
              Spent So Far: ₹{data.spent || 0}
            </Text>
          </Container>
        </Body>
      </Html>
    );
  }

  // DEFAULT FALLBACK
  return (
    <Html>
      <Body>
        <Text>Hello {userName}</Text>
      </Body>
    </Html>
  );
}

// STYLES
const styles = {
  body: {
    backgroundColor: "#f6f9fc",
    fontFamily: "Arial",
  },

  container: {
    backgroundColor: "#ffffff",
    padding: "20px",
    borderRadius: "8px",
    maxWidth: "500px",
    margin: "0 auto",
  },

  title: {
    fontSize: "24px",
    fontWeight: "bold",
    marginBottom: "10px",
  },

  text: {
    fontSize: "14px",
    marginBottom: "8px",
  },

  alert: {
    color: "red",
    fontWeight: "bold",
    fontSize: "16px",
  },
};
