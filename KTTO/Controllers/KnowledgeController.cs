using KTTO.Infrastructure;
using KTTO.Models;
using KTTO.Models.DTOS;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;


namespace KTTO.Controllers;

[ApiController]
[Route("api/goals/{goalId}/knowledges")]
public class KnowledgeController : ControllerBase
{
    private readonly KttoDbContext _context;

    public KnowledgeController(KttoDbContext context)
    {
        _context = context;
    }

    // GET: api/goals/{goalId}/knowledges - Retorna árvore completa
    [HttpGet]
    public async Task<ActionResult<IEnumerable<KnowledgeDto>>> GetKnowledges(Guid goalId)
    {
        var goalExists = await _context.Goals.AnyAsync(g => g.Id == goalId);
        if (!goalExists)
            return NotFound("Goal not found");

        // Carrega todos os conhecimentos do goal de uma vez
        var allKnowledges = await _context.Knowledges
            .Where(k => k.GoalId == goalId)
            .OrderBy(k => k.Title)
            .ToListAsync();

        // Monta a árvore em memória
        var roots = BuildTree(allKnowledges, null);

        return Ok(roots.Select(MapToDto));
    }

    private List<Knowledge> BuildTree(List<Knowledge> allNodes, Guid? parentId)
    {
        return allNodes
            .Where(k => k.ParentId == parentId)
            .Select(k => new Knowledge
            {
                Id = k.Id,
                Title = k.Title,
                Description = k.Description,
                IsCompleted = k.IsCompleted,
                ParentId = k.ParentId,
                GoalId = k.GoalId,
                CreatedAt = k.CreatedAt,
                Children = BuildTree(allNodes, k.Id)
            })
            .ToList();
    }

    // POST: api/goals/{goalId}/knowledges
    [HttpPost]
    public async Task<ActionResult<KnowledgeDto>> CreateKnowledge(
    Guid goalId,
    [FromBody] CreateKnowledgeDto dto)
    {
        var goalExists = await _context.Goals.AnyAsync(g => g.Id == goalId);
        if (!goalExists)
            return NotFound("Goal not found");

        if (dto.ParentId.HasValue)
        {
            var parentExists = await _context.Knowledges
                .AnyAsync(k => k.Id == dto.ParentId && k.GoalId == goalId);
            if (!parentExists)
                return BadRequest("Parent not found in this goal");
        }

        // Verifica duplicata no mesmo nível
        var duplicate = await _context.Knowledges
            .AnyAsync(k => k.GoalId == goalId
                        && k.ParentId == dto.ParentId
                        && k.Title.ToLower() == dto.Title.ToLower());

        if (duplicate)
            return BadRequest("Já existe um conhecimento com este nome neste nível.");

        var knowledge = new Knowledge
        {
            Id = Guid.NewGuid(),
            Title = dto.Title,
            Description = dto.Description,
            GoalId = goalId,
            ParentId = dto.ParentId
        };

        _context.Knowledges.Add(knowledge);
        await _context.SaveChangesAsync();

        return CreatedAtAction(null, MapToDto(knowledge));
    }

    // PUT: api/goals/{goalId}/knowledges/{id}
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateKnowledge(
        Guid goalId,
        Guid id,
        [FromBody] UpdateKnowledgeDto dto)
    {
        var knowledge = await _context.Knowledges
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == id);

        if (knowledge == null)
            return NotFound();

        knowledge.Title = dto.Title;
        knowledge.Description = dto.Description;
        knowledge.IsCompleted = dto.IsCompleted;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // PUT: api/goals/{goalId}/knowledges/{id}/toggle
    [HttpPut("{id}/toggle")]
    public async Task<IActionResult> ToggleKnowledge(Guid goalId, Guid id)
    {
        var knowledge = await _context.Knowledges
            .Include(k => k.Children)
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == id);

        if (knowledge == null)
            return NotFound();

        // Só permite toggle em itens folha (sem filhos)
        if (knowledge.Children.Any())
            return BadRequest("Não é possível marcar um grupo diretamente. Marque os itens individuais.");

        knowledge.IsCompleted = !knowledge.IsCompleted;
        await _context.SaveChangesAsync();

        // Atualiza o estado dos pais recursivamente
        await UpdateParentStatus(knowledge.ParentId, goalId);

        return Ok(new { knowledge.Id, knowledge.IsCompleted });
    }

    private async Task UpdateParentStatus(Guid? parentId, Guid goalId)
    {
        while (parentId.HasValue)
        {
            var parent = await _context.Knowledges
                .Include(k => k.Children)
                .FirstOrDefaultAsync(k => k.Id == parentId && k.GoalId == goalId);

            if (parent == null) break;

            var allChildrenCompleted = parent.Children.Any() && parent.Children.All(c => c.IsCompleted);

            if (parent.IsCompleted != allChildrenCompleted)
            {
                parent.IsCompleted = allChildrenCompleted;
                await _context.SaveChangesAsync();
            }

            parentId = parent.ParentId;
        }
    }

    // DELETE: api/goals/{goalId}/knowledges/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteKnowledge(Guid goalId, Guid id)
    {
        var knowledge = await _context.Knowledges
            .Include(k => k.Children)
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == id);

        if (knowledge == null)
            return NotFound();

        // Se tiver filhos, desvincula eles
        foreach (var child in knowledge.Children.ToList())
        {
            child.ParentId = knowledge.ParentId;
        }

        _context.Knowledges.Remove(knowledge);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // PUT: api/goals/{goalId}/knowledges/{id}/move
    [HttpPut("{id}/move")]
    public async Task<IActionResult> MoveKnowledge(
        Guid goalId,
        Guid id,
        [FromBody] MoveKnowledgeDto dto)
    {
        var knowledge = await _context.Knowledges
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == id);

        if (knowledge == null)
            return NotFound();

        // Evita ciclo: não pode mover para um filho seu
        if (dto.NewParentId.HasValue)
        {
            var isDescendant = await IsDescendant(id, dto.NewParentId.Value, goalId);
            if (isDescendant)
                return BadRequest("Não é possível mover para um de seus descendentes.");

            var parentExists = await _context.Knowledges
                .AnyAsync(k => k.Id == dto.NewParentId && k.GoalId == goalId);
            if (!parentExists)
                return BadRequest("Parent not found");
        }

        // Verifica duplicata no novo nível
        var duplicate = await _context.Knowledges
            .AnyAsync(k => k.GoalId == goalId
                        && k.ParentId == dto.NewParentId
                        && k.Title.ToLower() == knowledge.Title.ToLower()
                        && k.Id != id);

        if (duplicate)
            return BadRequest("Já existe um conhecimento com este nome no destino.");

        knowledge.ParentId = dto.NewParentId;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private async Task<bool> IsDescendant(Guid knowledgeId, Guid targetId, Guid goalId)
    {
        var current = await _context.Knowledges
            .FirstOrDefaultAsync(k => k.Id == targetId && k.GoalId == goalId);

        while (current != null)
        {
            if (current.Id == knowledgeId)
                return true;

            current = await _context.Knowledges
                .FirstOrDefaultAsync(k => k.Id == current.ParentId && k.GoalId == goalId);
        }

        return false;
    }

    private static KnowledgeDto MapToDto(Knowledge k) => new()
    {
        Id = k.Id,
        Title = k.Title,
        Description = k.Description,
        IsCompleted = k.IsCompleted,
        ParentId = k.ParentId,
        GoalId = k.GoalId,
        CreatedAt = k.CreatedAt,
        Children = k.Children.Select(MapToDto).ToList()
    };
}