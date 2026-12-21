using System;
using Hangfire;
using Owin;

// Only one pool may process the queue. If both slots did it, every scheduled job would run twice.
public static class JobRunner
{
    public static void Configure(IAppBuilder app)
    {
        // Every process may enqueue jobs and open the dashboard.
        GlobalConfiguration.Configuration.UseSqlServerStorage("Default");
        app.UseHangfireDashboard("/hangfire");

        // Fail-safe: only the pool named here processes the queue. If the variable is missing, nobody does.
        var runner = Environment.GetEnvironmentVariable("AB_JOB_POOL");
        var current = Environment.GetEnvironmentVariable("APP_POOL_ID");
        if (string.IsNullOrEmpty(runner) || !string.Equals(runner, current, StringComparison.OrdinalIgnoreCase)) return;

        app.UseHangfireServer(new BackgroundJobServerOptions
        {
            // Time for the job in progress to finish when the runner is updated.
            ShutdownTimeout = TimeSpan.FromSeconds(45)
        });
    }
}
