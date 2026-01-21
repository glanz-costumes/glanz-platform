-- Function to update product rating summary
CREATE OR REPLACE FUNCTION public.update_product_rating_summary()
RETURNS TRIGGER AS $$
DECLARE
    target_product_id uuid;
BEGIN
    -- Determine the product_id to update
    IF (TG_OP = 'DELETE') THEN
        target_product_id := OLD.product_id;
    ELSE
        target_product_id := NEW.product_id;
    END IF;

    -- Update the product stats for the target product
    -- We calculate avg and count ONLY for approved reviews
    UPDATE products
    SET
        rating_count = (
            SELECT count(*)
            FROM reviews
            WHERE product_id = target_product_id
            AND is_approved = true
        ),
        rating_average = (
            SELECT COALESCE(AVG(rating), 0)
            FROM reviews
            WHERE product_id = target_product_id
            AND is_approved = true
        )
    WHERE id = target_product_id;

    -- Handle edge case where product_id might be changed (unlikely for reviews but good for correctness)
    IF (TG_OP = 'UPDATE' AND OLD.product_id IS DISTINCT FROM NEW.product_id) THEN
        UPDATE products
        SET
            rating_count = (
                SELECT count(*)
                FROM reviews
                WHERE product_id = OLD.product_id
                AND is_approved = true
            ),
            rating_average = (
                SELECT COALESCE(AVG(rating), 0)
                FROM reviews
                WHERE product_id = OLD.product_id
                AND is_approved = true
            )
        WHERE id = OLD.product_id;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to execute the function on changes to reviews table
DROP TRIGGER IF EXISTS update_product_rating_trigger ON reviews;
CREATE TRIGGER update_product_rating_trigger
AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW
EXECUTE FUNCTION update_product_rating_summary();
