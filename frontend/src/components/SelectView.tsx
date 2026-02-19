import type React from "react";

export default function SelectView(): React.JSX.Element {
    const testItem = {
        title: "测试文本",
        difficulty: "Normal"
    }

    const items = [];
    for (let i = 0; i < 3; i++) {
        items.push(testItem)
    }
    return (
        <div className="h-screen flex justify-center">
            {/* 主要选择部分 */}
            <div className="w-3/5 h-full bg-gray-900 flex">
                {/* 左侧列表边栏 */}
                <div className="w-2/7 h-full min-h-0 overflow-y-auto scrollbar-hide">
                    <div className="flex flex-col ">
                        {Array.from({ length: 20 }, (_, i) => (
                            <SelectItem title={testItem.title} difficulty={testItem.difficulty} />
                        ))}

                    </div>
                </div>
                <div className="w-3/5 h-full ">
                    13213
                </div>

            </div>
        </div>
    )
}


function SelectItem(item: { title: string, difficulty: string }) {
    return (
        <div className="h-[80px] w-full flex flex-col">
            {/* 标题 */}

            <div>{item.title}</div>
            {/* 难度 */}
            <div>{item.difficulty}</div>

        </div>
    )
}