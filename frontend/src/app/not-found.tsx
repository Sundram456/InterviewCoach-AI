import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
            <Card className="w-full max-w-md border-2 border-dashed">
                <CardHeader className="text-center">
                    <div className="text-6xl font-black text-primary mb-2">404</div>
                    <CardTitle className="text-2xl">Page Not Found</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 text-center">
                    <p className="text-muted-foreground">
                        The page you are looking for doesn&apos;t exist or has been moved.
                    </p>
                    <div className="flex gap-2 justify-center">
                        <Button variant="outline" asChild>
                            <Link href="/">Home</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/dashboard">Return to Dashboard</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
