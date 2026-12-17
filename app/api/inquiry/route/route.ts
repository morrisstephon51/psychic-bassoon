/**
 * POST /api/inquiry/route
 * Route community inquiries to appropriate handlers using TypeSafe
 *
 * Request body:
 * {
 *   "inquiry": {
 *     "text": "I'm a new immigrant and need help with health insurance...",
 *     "context": "new immigrant, family of 4"
 *   },
 *   "handlers": [
 *     { "id": "faith_community", "name": "Faith Community Network", "focus": "..." },
 *     { "id": "health_navigator", "name": "Community Health Navigator", "focus": "..." }
 *   ]
 * }
 */

import { NextRequest, NextResponse } from "next/server";
import { routeInquiry } from "@/lib/services/typesafe-inquiry-router";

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

// Default handlers for The Plug AI
const DEFAULT_HANDLERS: Handler[] = [
  {
    id: "faith_community",
    name: "Faith Community Network",
    focus: "spiritual support, community connections, cultural navigation",
    availability: "available",
  },
  {
    id: "health_navigator",
    name: "Community Health Navigator",
    focus: "health access, insurance enrollment, preventive care",
    availability: "available",
  },
  {
    id: "education_partner",
    name: "Education & Skills Partner",
    focus: "job training, digital skills, financial literacy, ESL",
    availability: "available",
  },
  {
    id: "legal_services",
    name: "Legal Services",
    focus: "immigration assistance, tenants rights, documentation help",
    availability: "available",
  },
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { inquiry, handlers } = body;

    if (!inquiry || !inquiry.text) {
      return NextResponse.json(
        { error: "inquiry.text required" },
        { status: 400 }
      );
    }

    const inquiryToRoute: Inquiry = {
      text: inquiry.text,
      context: inquiry.context,
    };

    const handlersToUse = handlers || DEFAULT_HANDLERS;

    const routing = await routeInquiry(inquiryToRoute, handlersToUse);

    return NextResponse.json({
      success: true,
      routing,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Inquiry routing error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Routing failed",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/inquiry/route
 * Returns routing documentation and default handlers
 */
export async function GET() {
  return NextResponse.json({
    endpoint: "POST /api/inquiry/route",
    description:
      "Route community inquiries to appropriate handlers using TypeSafe AI",
    defaultHandlers: DEFAULT_HANDLERS,
    requestBodyExample: {
      inquiry: {
        text: "I need help with health insurance",
        context: "new immigrant, family of 4",
      },
      handlers: "optional, defaults to above handlers",
    },
    responseFormat: {
      success: true,
      routing: {
        inquiry_summary: "string",
        routing: {
          primary: {
            handler_id: "string",
            handler_name: "string",
            reason: "string",
            confidence: "0-1",
          },
          secondary: "array of handlers",
        },
        urgency: "HIGH | NORMAL",
        parameters: {
          literacy_level: "beginner | intermediate | advanced",
          needs_health_support: "boolean",
        },
      },
      timestamp: "ISO string",
    },
  });
}
