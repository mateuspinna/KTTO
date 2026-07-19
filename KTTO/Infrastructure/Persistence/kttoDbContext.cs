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
}