namespace KTTO.Models;

public class Knowledge
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public bool IsCompleted { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Hierarquia flexível: auto-relacionamento
    public Guid? ParentId { get; set; }
    public Knowledge? Parent { get; set; }
    public ICollection<Knowledge> Children { get; set; } = new List<Knowledge>();

    // Relacionamento com Goal
    public Guid GoalId { get; set; }
    public Goal Goal { get; set; } = null!;
}