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
    public DbSet<KnowledgeContent> KnowledgeContents => Set<KnowledgeContent>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<Alternative> Alternatives => Set<Alternative>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Knowledge>()
            .HasOne(k => k.Parent)
            .WithMany(k => k.Children)
            .HasForeignKey(k => k.ParentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Knowledge>()
            .HasOne(k => k.Goal)
            .WithMany(g => g.Knowledges)
            .HasForeignKey(k => k.GoalId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<KnowledgeContent>()
            .HasOne(kc => kc.Knowledge)
            .WithMany()
            .HasForeignKey(kc => kc.KnowledgeId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Question>()
            .HasOne(q => q.KnowledgeContent)
            .WithMany()
            .HasForeignKey(q => q.KnowledgeContentId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Alternative>()
            .HasOne(a => a.Question)
            .WithMany(q => q.Alternatives)
            .HasForeignKey(a => a.QuestionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}