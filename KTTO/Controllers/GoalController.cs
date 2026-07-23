using KTTO.Infrastructure;
using KTTO.Models;
using KTTO.Models.DTOS;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KTTO.Controllers;

[ApiController]
[Route("api/goals")]
public class GoalController : ControllerBase
{
	private readonly KttoDbContext _context;

	public GoalController(KttoDbContext context)
	{
		_context = context;
	}

    // GET: api/goals
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetGoals()
    {
        var goals = await _context.Goals
            .Include(g => g.Knowledges)
            .Select(g => new
            {
                g.Id,
                g.Name,
                g.Description,
                g.Deadline,
                TotalKnowledges = g.Knowledges.Count,
                CompletedKnowledges = g.Knowledges.Count(k => k.IsCompleted),
                Progress = g.Knowledges.Any()
                    ? (int)Math.Round((double)g.Knowledges.Count(k => k.IsCompleted) / g.Knowledges.Count() * 100)
                    : 0
            })
            .ToListAsync();

        return Ok(goals);
    }

    // GET: api/goals/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<object>> GetGoal(Guid id)
    {
        var goal = await _context.Goals
            .Include(g => g.Knowledges)
            .FirstOrDefaultAsync(g => g.Id == id);

        if (goal == null)
            return NotFound();

        return Ok(new
        {
            goal.Id,
            goal.Name,
            goal.Description,
            goal.Deadline,
            TotalKnowledges = goal.Knowledges.Count,
            CompletedKnowledges = goal.Knowledges.Count(k => k.IsCompleted),
            Progress = goal.Knowledges.Any()
                ? (int)Math.Round((double)goal.Knowledges.Count(k => k.IsCompleted) / goal.Knowledges.Count() * 100)
                : 0
        });
    }

    // POST: api/goals
    [HttpPost]
	public async Task<ActionResult<Goal>> CreateGoal([FromBody] CreateGoalDto dto)
	{
		var goal = new Goal
		{
			Id = Guid.NewGuid(),
			Name = dto.Name,
			Description = dto.Description,
			Deadline = dto.Deadline
		};

		_context.Goals.Add(goal);
		await _context.SaveChangesAsync();

		return CreatedAtAction(nameof(GetGoal), new { id = goal.Id }, goal);
	}

	// PUT: api/goals/{id}
	[HttpPut("{id}")]
	public async Task<IActionResult> UpdateGoal(Guid id, [FromBody] UpdateGoalDto dto)
	{
		var goal = await _context.Goals.FindAsync(id);

		if (goal == null)
			return NotFound();

		goal.Name = dto.Name;
		goal.Description = dto.Description;
		goal.Deadline = dto.Deadline;

		await _context.SaveChangesAsync();

		return NoContent();
	}

    // DELETE: api/goals/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteGoal(Guid id)
    {
        var goal = await _context.Goals
            .Include(g => g.Knowledges)
            .FirstOrDefaultAsync(g => g.Id == id);

        if (goal == null)
            return NotFound();

        // Remove manualmente todos os conhecimentos (e seus filhos em cascata)
        foreach (var knowledge in goal.Knowledges.ToList())
        {
            await DeleteKnowledgeRecursive(knowledge);
        }

        _context.Goals.Remove(goal);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private async Task DeleteKnowledgeRecursive(Knowledge knowledge)
    {
        // Busca filhos
        var children = await _context.Knowledges
            .Where(k => k.ParentId == knowledge.Id)
            .ToListAsync();

        foreach (var child in children)
        {
            await DeleteKnowledgeRecursive(child);
        }

        _context.Knowledges.Remove(knowledge);
    }
}