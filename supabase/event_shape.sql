-- Shape of an event image in the website popup, chosen in the admin panel.
ALTER TABLE public.gift_slides ADD COLUMN IF NOT EXISTS shape text NOT NULL DEFAULT 'square'
  CONSTRAINT gift_slides_shape_check CHECK (shape IN ('square','portrait','landscape'));
