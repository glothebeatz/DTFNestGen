CREATE TABLE "design_placements" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" varchar NOT NULL,
	"design_id" varchar NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"width" real NOT NULL,
	"height" real NOT NULL,
	"rotation" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "designs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" varchar,
	"name" text NOT NULL,
	"filename" text NOT NULL,
	"width" real NOT NULL,
	"height" real NOT NULL,
	"x" real DEFAULT 0 NOT NULL,
	"y" real DEFAULT 0 NOT NULL,
	"rotation" integer DEFAULT 0 NOT NULL,
	"copies" integer DEFAULT 1 NOT NULL,
	"file_data" text,
	"category" text DEFAULT 'uncategorized',
	"tags" jsonb DEFAULT '[]'::jsonb,
	"customer_name" text,
	"project_type" text DEFAULT 'standard',
	"version" integer DEFAULT 1 NOT NULL,
	"original_design_id" varchar,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp,
	"average_quantity" real DEFAULT 1,
	"file_size" integer,
	"color_count" integer,
	"complexity" text DEFAULT 'medium',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" varchar NOT NULL,
	"name" text NOT NULL,
	"customer_name" text NOT NULL,
	"customer_email" text,
	"customer_phone" text,
	"priority" text DEFAULT 'normal' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"job_type" text DEFAULT 'standard' NOT NULL,
	"total_designs" integer DEFAULT 0 NOT NULL,
	"total_pieces" integer DEFAULT 0 NOT NULL,
	"estimated_material_cost" real DEFAULT 0,
	"estimated_labor_cost" real DEFAULT 0,
	"total_cost" real DEFAULT 0,
	"selling_price" real DEFAULT 0,
	"profit_margin" real DEFAULT 0,
	"estimated_duration" integer,
	"due_date" timestamp,
	"started_at" timestamp,
	"completed_at" timestamp,
	"delivered_at" timestamp,
	"notes" text,
	"special_instructions" text,
	"assigned_operator" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "layout_templates" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"category" text DEFAULT 'custom' NOT NULL,
	"customer_name" text,
	"canvas_width" real NOT NULL,
	"canvas_height" real NOT NULL,
	"unit" text DEFAULT 'mm' NOT NULL,
	"canvas_settings" jsonb,
	"design_placements" jsonb,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"last_used_at" timestamp,
	"is_public" boolean DEFAULT false NOT NULL,
	"average_utilization" real DEFAULT 0,
	"design_count" integer DEFAULT 0,
	"target_design_types" jsonb DEFAULT '[]'::jsonb,
	"tags" jsonb DEFAULT '[]'::jsonb,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"canvas_width" real NOT NULL,
	"canvas_height" real NOT NULL,
	"unit" text DEFAULT 'mm' NOT NULL,
	"material_cost_per_cm2" real DEFAULT 0.05 NOT NULL,
	"canvas_settings" jsonb,
	"last_saved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"email_verification_token" text,
	"password_reset_token" text,
	"password_reset_token_expiry" timestamp,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"company_name" text NOT NULL,
	"monthly_dtf_volume" text,
	"current_challenges" text,
	"plan_type" text DEFAULT 'trial' NOT NULL,
	"trial_start_date" timestamp DEFAULT now(),
	"trial_end_date" timestamp,
	"subscription_status" text DEFAULT 'trial' NOT NULL,
	"has_completed_onboarding" boolean DEFAULT false NOT NULL,
	"designs_processed" integer DEFAULT 0 NOT NULL,
	"material_saved_cm2" real DEFAULT 0 NOT NULL,
	"money_saved_amount" real DEFAULT 0 NOT NULL,
	"last_login_at" timestamp,
	"session_token" text,
	"session_expiry" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "design_placements" ADD CONSTRAINT "design_placements_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_placements" ADD CONSTRAINT "design_placements_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "designs" ADD CONSTRAINT "designs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;