/**
 * The Plug AI: Community Inquiry Router with TypeSafe
 * Routes faith/health/education inquiries to appropriate handlers
 * Pattern: Function Calling + Routing (select handler + fill parameters)
 */

interface Handler {
  id: string;
  name: string;
  focus: string;
  availability: string;
}

interface Inquiry {
  text: string;
  context?: string;
}

interface RoutingDecision {
  inquiry_summary: string;
  routing: {
    primary: {
      handler_id: string;
      handler_name: string;
      reason: string;
      confidence: number;
    };
    secondary: Array<{
      handler_id: string;
      handler_name: string;
    }>;
  };
  urgency: "HIGH" | "NORMAL";
  parameters: {
    literacy_level: "beginner" | "intermediate" | "advanced";
    needs_health_support: boolean;
  };
  raw_judgments: Record<string, unknown>;
}

const TYPESAFE_API_BASE = "https://api.typesafe.ai";

async function callTypeSafeAPI(
  state: Record<string, unknown>,
  questions: Array<Record<string, unknown>>
): Promise<Record<string, unknown>> {
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (!apiKey) {
    throw new Error("TYPESAFE_API_KEY not configured");
  }

  const response = await fetch(`${TYPESAFE_API_BASE}/v1/ask`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      state,
      questions,
      model: "jev",
    }),
  });

  if (!response.ok) {
    throw new Error(
      `TypeSafe API error: ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

/**
 * Route a community inquiry to the appropriate handler(s)
 * Uses TypeSafe to select primary handler, identify urgency, and assess literacy
 */
export async function routeInquiry(
  inquiry: Inquiry,
  availableHandlers: Handler[]
): Promise<RoutingDecision> {
  const state = {
    inquiry_text: inquiry.text,
    inquiry_context: inquiry.context || "unspecified",
    available_handlers: availableHandlers.map((h) => ({
      id: h.id,
      name: h.name,
      focus: h.focus,
      availability: h.availability,
    })),
  };

  const questions = [
    {
      id: "primary_handler",
      instructions:
        "Which handler is the best PRIMARY fit for this inquiry? Choose one handler that best matches the person's needs.",
      criteria: availableHandlers.map((h) => ({
        choice: h.id,
        description: `${h.name}: ${h.focus}`,
      })),
    },
    {
      id: "is_urgent",
      instructions:
        "Is this inquiry urgent or time-sensitive? Does it require immediate action or escalation?",
      criteria: [
        { choice: "yes", description: "Time-sensitive or urgent need" },
        { choice: "no", description: "Can be handled in normal workflow" },
      ],
    },
    {
      id: "has_health_component",
      instructions:
        "Does this inquiry involve health/medical needs or health literacy?",
      criteria: [
        { choice: "yes", description: "Involves health topics" },
        { choice: "no", description: "Not health-related" },
      ],
    },
    {
      id: "literacy_level",
      instructions:
        "What is the person's apparent health/financial literacy level based on their inquiry language and context?",
      criteria: [
        {
          choice: "beginner",
          description: "Very new to topic, needs foundational education",
        },
        {
          choice: "intermediate",
          description: "Some knowledge, needs clarification/guidance",
        },
        {
          choice: "advanced",
          description: "Knowledgeable, needs specific resources/optimization",
        },
      ],
    },
  ];

  const response = (await callTypeSafeAPI(state, questions)) as any;

  // Extract judgments
  const judgments: Record<string, any> = {};
  for (const q of response.questions) {
    judgments[q.id] = {
      answer: q.answer.choice,
      confidence: q.answer.confidence,
    };
  }

  // Build routing decision
  const primaryHandler = availableHandlers.find(
    (h) => h.id === judgments.primary_handler.answer
  );
  if (!primaryHandler) {
    throw new Error("No matching handler found");
  }

  const secondaryHandlers = [];
  if (judgments.has_health_component.answer === "yes") {
    const healthHandler = availableHandlers.find((h) =>
      h.id.includes("health")
    );
    if (healthHandler && healthHandler.id !== primaryHandler.id) {
      secondaryHandlers.push(healthHandler);
    }
  }

  return {
    inquiry_summary: inquiry.text.substring(0, 100),
    routing: {
      primary: {
        handler_id: primaryHandler.id,
        handler_name: primaryHandler.name,
        reason: `Best match for inquiry type`,
        confidence: judgments.primary_handler.confidence,
      },
      secondary: secondaryHandlers.map((h) => ({
        handler_id: h.id,
        handler_name: h.name,
      })),
    },
    urgency: judgments.is_urgent.answer === "yes" ? "HIGH" : "NORMAL",
    parameters: {
      literacy_level: judgments.literacy_level.answer,
      needs_health_support: judgments.has_health_component.answer === "yes",
    },
    raw_judgments: judgments,
  };
}

/**
 * Batch route multiple inquiries in parallel
 */
export async function batchRouteInquiries(
  inquiries: Inquiry[],
  handlers: Handler[]
): Promise<RoutingDecision[]> {
  return Promise.all(
    inquiries.map((inquiry) => routeInquiry(inquiry, handlers))
  );
}
