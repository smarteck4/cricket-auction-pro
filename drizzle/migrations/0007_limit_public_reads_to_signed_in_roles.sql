DROP POLICY IF EXISTS "Authenticated users can view bids" ON public.bids;
CREATE POLICY "Owners and admins can view bids"
ON public.bids
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND (
    owner_id = public.get_owner_id(auth.uid())
    OR public.is_admin_or_super(auth.uid())
  )
);

DROP POLICY IF EXISTS "Anyone can view players" ON public.players;
CREATE POLICY "Signed-in app roles can view players"
ON public.players
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND (
    public.has_role(auth.uid(), 'spectator'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
    OR public.is_admin_or_super(auth.uid())
  )
);

DROP POLICY IF EXISTS "Anyone can view auction" ON public.current_auction;
CREATE POLICY "Signed-in app roles can view auction"
ON public.current_auction
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND (
    public.has_role(auth.uid(), 'spectator'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
    OR public.is_admin_or_super(auth.uid())
  )
);

DROP POLICY IF EXISTS "Anyone can view auction activity" ON public.auction_events;
CREATE POLICY "Signed-in app roles can view auction activity"
ON public.auction_events
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND (
    public.has_role(auth.uid(), 'spectator'::public.app_role)
    OR public.has_role(auth.uid(), 'owner'::public.app_role)
    OR public.is_admin_or_super(auth.uid())
  )
);