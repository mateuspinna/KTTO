namespace KTTO.Models;

public class Question
{
    public Guid Id { get; set; }

    public string Statement { get; set; } = string.Empty;

    public string? Explanation { get; set; }

    public string? Discipline { get; set; }

    public string? Topic { get; set; }

    public DifficultyLevel Difficulty { get; set; } = DifficultyLevel.Medium;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Relacionamento
    public Guid KnowledgeContentId { get; set; }
    public KnowledgeContent KnowledgeContent { get; set; } = null!;

    public ICollection<Alternative> Alternatives { get; set; } = new List<Alternative>();
}

public enum DifficultyLevel
{
    Easy,
    Medium,
    Hard
}