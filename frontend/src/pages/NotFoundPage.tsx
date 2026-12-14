import { Link } from "react-router";
import PageHeader from "../components/ui/PageHeader";

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" description="That page doesn't exist." />
      <Link to="/" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
        ← Back to overview
      </Link>
    </>
  );
}
