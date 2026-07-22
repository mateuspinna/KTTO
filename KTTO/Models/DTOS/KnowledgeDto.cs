namespace KTTO.Models.DTOS;

public class KnowledgeDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsCompleted { get; set; }
    public Guid? ParentId { get; set; }
    public Guid GoalId { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<KnowledgeDto> Children { get; set; } = new();
}

public class CreateKnowledgeDto
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public Guid? ParentId { get; set; }
}

public class UpdateKnowledgeDto
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsCompleted { get; set; }
}

public class MoveKnowledgeDto
{
    public Guid? NewParentId { get; set; }
}