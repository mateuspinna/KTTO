using KTTO.Models;
using Microsoft.EntityFrameworkCore;

namespace KTTO.Infrastructure;

public class KttoDbContext : DbContext
{
    public KttoDbContext(DbContextOptions<KttoDbContext> options)
        : base(options)
    {
    }

    public DbSet<Goal> Goals => Set<Goal>();
    public DbSet<Knowledge> Knowledges => Set<Knowledge>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Auto-relacionamento do Knowledge
        modelBuilder.Entity<Knowledge>()
            .HasOne(k => k.Parent)
            .WithMany(k => k.Children)
            .HasForeignKey(k => k.ParentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relacionamento Goal -> Knowledge
        modelBuilder.Entity<Knowledge>()
            .HasOne(k => k.Goal)
            .WithMany(g => g.Knowledges)
            .HasForeignKey(k => k.GoalId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}