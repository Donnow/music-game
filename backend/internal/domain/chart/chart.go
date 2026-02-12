package chart

const (
	DiffEasy   uint8 = 1 // 绿色
	DiffNormal uint8 = 3 // 蓝色
	DiffHard   uint8 = 5 // 橙色
	DiffExpert uint8 = 7 // 红色

	NoteTypeTap  = "TAP"
	NoteTypeHold = "HOLD"
)

type MetaData struct {
	Title      string // 标题
	Artist     string // 作曲者
	Charter    string // 谱面作者
	Difficulty int    // 难度等级
}

type Node struct {
	Type    string
	Time    float64 // 开始时间
	EndTime float64 // 结束时间
	Lane    int64   //轨道
}

type Chart struct {
	MetaData MetaData
	Nodes    []Node
}
