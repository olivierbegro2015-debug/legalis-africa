import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { returnSearch } from "@/lib/auth-return";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    // The sign-in page is told which private page was asked for, so it can open it afterwards.
    if (!user) throw redirect({ to: "/auth", search: returnSearch(location.pathname) });
    return { user };
  },
  component: () => <Outlet />,
});
