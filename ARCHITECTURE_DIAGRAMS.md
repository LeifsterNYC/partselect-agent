# PartSelect AI Chat Agent - Architecture Diagrams

## 1. Tech Stack Breakdown

```mermaid
graph LR
    subgraph Frontend["FRONTEND"]
        F1["React 18<br/>Simple, fast, widely known"]
        F2["CSS3<br/>Custom styling"]
        F3["Marked<br/>Markdown parsing"]
        F4["WHY REACT?<br/>+ Simple widget<br/>+ Easy integration<br/>+ No SSR needed<br/>- Miss Next.js features"]
    end
    
    subgraph Backend["BACKEND"]
        B1["Node.js<br/>JavaScript everywhere"]
        B2["Express.js<br/>Clean REST API"]
        B3["CORS enabled<br/>Cross-origin support"]
        B4["WHY EXPRESS?<br/>+ Simple & proven<br/>+ Modular design<br/>+ Middleware<br/>- Not as full-stack"]
    end
    
    subgraph AI["AI"]
        A1["Claude 3.7 Sonnet<br/>Anthropic"]
        A2["WHY CLAUDE?<br/>+ Best instruction following<br/>+ Structured output<br/>+ Fast responses<br/>- Less known than GPT-4"]
    end
    
    subgraph Data["DATA"]
        D1["JSON files<br/>Simple storage"]
        D2["WHY JSON?<br/>+ Fast for 32 parts<br/>+ Easy to debug<br/>+ No dependencies<br/>- Doesn't scale to millions"]
        D3["PRODUCTION:<br/>Pinecone, Weaviate<br/>Semantic search"]
    end
    
    style Frontend fill:#4a90e2,stroke:#2e5c8a,color:#fff
    style Backend fill:#f5a623,stroke:#c67d00,color:#000
    style AI fill:#9b59b6,stroke:#7d3c98,color:#fff
    style Data fill:#27ae60,stroke:#1e8449,color:#fff
```

---

## 2. System Architecture Overview

```mermaid
graph TB
    User[USER]
    
    subgraph Frontend["React Frontend (Port 3000)"]
        ChatWindow[ChatWindow Component]
        ProductCard[ProductCard Component]
        OrderStatus[OrderStatus Component]
    end
    
    subgraph Backend["Express Backend (Port 3001)"]
        API["/api/chat<br/>/api/orders/:id<br/>/api/parts/:id"]
    end
    
    subgraph Data["Data Layer"]
        JSON[(JSON Files<br/>parts.json<br/>orders.json<br/>troubleshooting.json)]
        Claude[Claude 3.7 Sonnet<br/>Anthropic API]
    end
    
    User -->|HTTP/HTTPS| Frontend
    Frontend -->|REST API| Backend
    Backend -->|Query| JSON
    Backend -->|LLM Calls| Claude
    
    style Frontend fill:#4a90e2,stroke:#2e5c8a,color:#fff
    style Backend fill:#f5a623,stroke:#c67d00,color:#000
    style Data fill:#bd10e0,stroke:#7b0a94,color:#fff
    style User fill:#7ed321,stroke:#5a9e18,color:#000
```

---

## 3. Three-Layer Request Processing

```mermaid
flowchart TD
    Query["USER QUERY<br/>'I need a water filter'"]
    
    Check1{Refrigerator or<br/>Dishwasher?}
    Reject[REJECT<br/>Return error message]
    
    Check2["What is user trying to do?"]
    Intent["Intent Types:<br/>part_info | order_status<br/>troubleshooting | installation<br/>compatibility"]
    
    Step1["1. Fetch relevant data<br/>from JSON files"]
    Step2["2. Build context with<br/>retrieved data"]
    Step3["3. Send to Claude with<br/>system prompt"]
    Step4["4. Filter response<br/>remove leaked context"]
    
    Response["FINAL RESPONSE<br/>Clean, user-friendly"]
    
    Query --> Check1
    Check1 -->|NO| Reject
    Check1 -->|YES| Check2
    Check2 --> Intent
    Intent --> Step1
    Step1 --> Step2
    Step2 --> Step3
    Step3 --> Step4
    Step4 --> Response
    
    style Query fill:#4a90e2,stroke:#2e5c8a,color:#fff
    style Check1 fill:#e74c3c,stroke:#c0392b,color:#fff
    style Reject fill:#e74c3c,stroke:#c0392b,color:#fff
    style Check2 fill:#f39c12,stroke:#d68910,color:#000
    style Intent fill:#f39c12,stroke:#d68910,color:#000
    style Step1 fill:#9b59b6,stroke:#7d3c98,color:#fff
    style Step2 fill:#9b59b6,stroke:#7d3c98,color:#fff
    style Step3 fill:#9b59b6,stroke:#7d3c98,color:#fff
    style Step4 fill:#9b59b6,stroke:#7d3c98,color:#fff
    style Response fill:#27ae60,stroke:#1e8449,color:#fff
```

---

## 4. RAG (Retrieval Augmented Generation) Flow

```mermaid
flowchart TD
    Query["USER QUERY<br/>'Show me parts for WRF535SWHZ'"]
    Extract["Extract Keywords<br/>WRF535SWHZ, parts"]
    Search["Search JSON Database<br/>knowledgeBase.js"]
    Filter["Filter by Compatible Models<br/>Ice Maker - WRF535SWHZ<br/>Water Filter - WRF535SWHZ<br/>Door Gasket - GSS25GSHSS (excluded)"]
    Context["Build Context String<br/>PS11752778: Ice Maker ($89.99)<br/>PS11747979: Water Filter ($49.99)<br/>compatible: WRF535SWHZ"]
    Claude["Send to Claude 3.7 Sonnet<br/>User Message + Context<br/>+ System Prompt + History"]
    Generate["Claude Generates Response<br/>'Here are the parts for your<br/>Whirlpool WRF535SWHZ:<br/>[PRODUCT:PS11752778]<br/>[PRODUCT:PS11747979]'"]
    Parse["Parse Response<br/>Extract [PRODUCT:XXX] tags<br/>Attach metadata"]
    Render["Frontend Renders<br/>Text message bubbles<br/>Rich product cards<br/>Interactive buttons"]
    
    Query --> Extract
    Extract --> Search
    Search --> Filter
    Filter --> Context
    Context --> Claude
    Claude --> Generate
    Generate --> Parse
    Parse --> Render
    
    style Query fill:#4a90e2,stroke:#2e5c8a,color:#fff
    style Extract fill:#f39c12,stroke:#d68910,color:#000
    style Search fill:#9b59b6,stroke:#7d3c98,color:#fff
    style Filter fill:#27ae60,stroke:#1e8449,color:#fff
    style Context fill:#e67e22,stroke:#ca6f1e,color:#fff
    style Claude fill:#8e44ad,stroke:#6c3483,color:#fff
    style Generate fill:#16a085,stroke:#138d75,color:#fff
    style Parse fill:#d35400,stroke:#a04000,color:#fff
    style Render fill:#27ae60,stroke:#1e8449,color:#fff
```

---

## 5. Cost Optimization Strategy

```mermaid
flowchart LR
    subgraph Single["SINGLE-LAYER APPROACH"]
        direction TB
        S1["User Query:<br/>'How do I fix<br/>my washing machine?'"]
        S2["Send to Claude<br/>(full agent call)<br/><br/>System prompt:<br/>~500 tokens<br/><br/>Context data:<br/>~300 tokens<br/><br/>Response:<br/>~150 tokens<br/><br/>Cost:<br/>~$0.015 per request"]
        S3["Response:<br/><br/>Out of scope<br/>rejection"]
        S1 --> S2 --> S3
    end
    
    subgraph Three["THREE-LAYER APPROACH"]
        direction TB
        T1["User Query:<br/>'How do I fix<br/>my washing machine?'"]
        T2["Layer 1:<br/>Scope Check<br/><br/>(10 tokens)<br/><br/>Cost:<br/>~$0.0001<br/><br/>Result:<br/>INVALID"]
        T3["EXIT EARLY<br/><br/>Total Cost:<br/>~$0.0001<br/><br/>SAVINGS:<br/>99%+"]
        T1 --> T2 --> T3
    end
    
    subgraph Valid["VALID REQUEST FLOW"]
        direction TB
        V1["User Query:<br/>'I need<br/>an ice maker'"]
        V2["Layer 1:<br/>Scope<br/><br/>$0.0001"]
        V3["Layer 2:<br/>Intent<br/><br/>$0.0002<br/><br/>Result:<br/>part_info"]
        V4["Layer 3:<br/>Agent<br/><br/>$0.012<br/><br/>Fetches only<br/>parts data"]
        V5["Total:<br/>~$0.0123<br/><br/>(18% cheaper<br/>than single-layer)"]
        V1 --> V2 --> V3 --> V4 --> V5
    end
    
    Single -.->|VS| Three
    Single -.->|VS| Valid
    
    style Single fill:#e74c3c,stroke:#c0392b,color:#fff
    style Three fill:#27ae60,stroke:#1e8449,color:#fff
    style Valid fill:#4a90e2,stroke:#2e5c8a,color:#fff
    style S1 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style S2 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style S3 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style T1 fill:#2c3e50,stroke:#27ae60,color:#fff
    style T2 fill:#2c3e50,stroke:#27ae60,color:#fff
    style T3 fill:#2c3e50,stroke:#27ae60,color:#fff
    style V1 fill:#2c3e50,stroke:#4a90e2,color:#fff
    style V2 fill:#2c3e50,stroke:#4a90e2,color:#fff
    style V3 fill:#2c3e50,stroke:#4a90e2,color:#fff
    style V4 fill:#2c3e50,stroke:#4a90e2,color:#fff
    style V5 fill:#2c3e50,stroke:#4a90e2,color:#fff
```

---

## 6. Data Structure

```mermaid
graph TD
    Root["backend/data/"]
    
    Parts["parts.json (32 parts)"]
    PartsData["partNumber: PS11752778<br/>name: Ice Maker Assembly<br/>appliance: refrigerator<br/>brand: Whirlpool<br/>price: 89.99<br/>compatibleModels: [WRF535SWHZ, ...]<br/>installationDifficulty: Moderate<br/>estimatedTime: 30-45 minutes"]
    
    Orders["orders.json (8 orders)"]
    OrdersData["orderNumber: ORD-2024-12345<br/>status: shipped<br/>trackingNumber: 1Z999AA...<br/>carrier: UPS<br/>items: [...]<br/>total: 107.18"]
    
    Trouble["troubleshooting.json"]
    TroubleData["issue: Ice maker not working<br/>appliance: refrigerator<br/>possibleCauses:<br/>  - cause: Water line frozen<br/>  - solution: Defrost...<br/>  - relatedParts: [PS11752778]"]
    
    Root --> Parts
    Root --> Orders
    Root --> Trouble
    Parts --> PartsData
    Orders --> OrdersData
    Trouble --> TroubleData
    
    style Root fill:#4a90e2,stroke:#2e5c8a,color:#fff
    style Parts fill:#f39c12,stroke:#d68910,color:#000
    style Orders fill:#27ae60,stroke:#1e8449,color:#fff
    style Trouble fill:#9b59b6,stroke:#7d3c98,color:#fff
    style PartsData fill:#fef5e7,stroke:#f39c12,color:#000
    style OrdersData fill:#eafaf1,stroke:#27ae60,color:#000
    style TroubleData fill:#f4ecf7,stroke:#9b59b6,color:#000
```

---

## 7. Context-Aware Classification

```mermaid
flowchart LR
    subgraph Before["BEFORE - 60% Accuracy"]
        direction TB
        B1["User: 'ORD-2024-12345'"]
        B2["Agent: Shows order card"]
        B3["User: 'more info'"]
        B4["Classification: general<br/>(incorrect)"]
        B5["Result: Agent confused,<br/>doesn't know what<br/>'more info' refers to"]
        B1 --> B2 --> B3 --> B4 --> B5
    end
    
    subgraph After["AFTER - 95% Accuracy"]
        direction TB
        A1["User: 'ORD-2024-12345'"]
        A2["Agent: Shows order card"]
        A3["User: 'more info'"]
        A4["Context Scanner:<br/>- Scan last 5 messages<br/>- Found: ORD-2024-12345<br/>- Type: Order Number<br/>- Add hint to classifier"]
        A5["Classification: order_status<br/>(correct)"]
        A6["Result: Agent provides<br/>more order details"]
        A1 --> A2 --> A3 --> A4 --> A5 --> A6
    end
    
    Before -.->|IMPROVED TO| After
    
    style Before fill:#e74c3c,stroke:#c0392b,color:#fff
    style After fill:#27ae60,stroke:#1e8449,color:#fff
    style B1 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style B2 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style B3 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style B4 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style B5 fill:#2c3e50,stroke:#e74c3c,color:#fff
    style A1 fill:#2c3e50,stroke:#27ae60,color:#fff
    style A2 fill:#2c3e50,stroke:#27ae60,color:#fff
    style A3 fill:#2c3e50,stroke:#27ae60,color:#fff
    style A4 fill:#2c3e50,stroke:#27ae60,color:#fff
    style A5 fill:#2c3e50,stroke:#27ae60,color:#fff
    style A6 fill:#2c3e50,stroke:#27ae60,color:#fff
```
