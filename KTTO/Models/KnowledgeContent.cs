using KTTO.Models;

public class KnowledgeContent
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Content { get; set; }
    public ContentType Type { get; set; }
    public string? Category { get; set; }
    public string? Link { get; set; }
    public MaterialType? MaterialType { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public Guid KnowledgeId { get; set; }
    public Knowledge Knowledge { get; set; } = null!;
}

public enum ContentType
{
    TecnicoConceitual,
    ProceduralNormativo,
    Materiais,
    EstrategicoSistemico
}

public enum MaterialType
{
    Video,
    PDF,
    Artigo,
    Site,
    Livro,
    Outro
}