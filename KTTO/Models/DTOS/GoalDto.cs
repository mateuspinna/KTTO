namespace KTTO.Models.DTOS
{
    public class CreateGoalDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateOnly? Deadline { get; set; }
    }

    public class UpdateGoalDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateOnly? Deadline { get; set; }
    }
}
