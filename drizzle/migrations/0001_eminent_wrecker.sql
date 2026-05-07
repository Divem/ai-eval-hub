CREATE INDEX "price_points_plan_captured_idx" ON "price_points" USING btree ("pricing_plan_id","captured_at");--> statement-breakpoint
CREATE INDEX "pricing_plans_is_current_status_idx" ON "pricing_plans" USING btree ("is_current","approval_status");--> statement-breakpoint
CREATE INDEX "pricing_plans_product_current_idx" ON "pricing_plans" USING btree ("product_id","is_current");--> statement-breakpoint
CREATE INDEX "products_vendor_id_idx" ON "products" USING btree ("vendor_id");